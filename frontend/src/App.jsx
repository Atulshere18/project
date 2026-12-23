import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from "recharts";
import {
  Activity, AlertCircle, AlertTriangle, Check, ChevronRight, CircleDot,
  Clock3, Database, Filter, RefreshCw, Search, ShieldCheck, ShieldAlert,
  XCircle
} from "lucide-react";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: import.meta.env.VITE_SENTINEL_API_TOKEN
    ? { Authorization: `Bearer ${import.meta.env.VITE_SENTINEL_API_TOKEN}` }
    : {}
});

const statuses = ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"];
const severityClass = value => `severity severity-${String(value || "LOW").toLowerCase()}`;
const statusClass = value => `status-tag status-${String(value || "OPEN").toLowerCase()}`;
const formatDate = value => value ? new Date(value).toLocaleString() : "—";

export default function App() {
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [status, setStatus] = useState("Connecting");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [health, eventResult, alertResult] = await Promise.all([
        api.get("/health"),
        api.get("/events?limit=100"),
        api.get("/alerts?limit=200")
      ]);
      setStatus(health.data.status === "ok" ? "Connected" : "Degraded");
      setEvents(eventResult.data.data || []);
      setAlerts(alertResult.data.alerts || []);
      setSelected(current => current
        ? (alertResult.data.alerts || []).find(item => item._id === current._id) || null
        : null);
    } catch (err) {
      setStatus("API unavailable");
      setError(err.response?.data?.error || err.message || "Unable to load security data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!selected?._id) { setAuditEntries([]); return; }
    let active = true;
    setAuditLoading(true);
    api.get(`/alerts/${selected._id}/audit?limit=100`)
      .then(result => { if (active) setAuditEntries(result.data.audit || []); })
      .catch(() => { if (active) setAuditEntries([]); })
      .finally(() => { if (active) setAuditLoading(false); });
    return () => { active = false; };
  }, [selected?._id, selected?.status]);

  const visibleAlerts = useMemo(() => alerts.filter(alert => {
    const matchesStatus = filter === "ALL" || alert.status === filter;
    const haystack = [alert.title, alert.category, alert.userId, alert.ipAddress, alert.description]
      .filter(Boolean).join(" ").toLowerCase();
    return matchesStatus && haystack.includes(search.toLowerCase());
  }), [alerts, filter, search]);

  const analytics = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return { date, label: date.toLocaleDateString(undefined, { weekday: "short" }), successful: 0, failed: 0 };
    });
    for (const event of events) {
      const timestamp = new Date(event.timestamp);
      if (Number.isNaN(timestamp.getTime())) continue;
      const day = days.find(item => item.date.toDateString() === timestamp.toDateString());
      if (!day) continue;
      if (event.status === "FAILED") day.failed += 1;
      else if (event.status === "SUCCESS") day.successful += 1;
    }
    const severity = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map(level => ({
      name: level,
      value: alerts.filter(alert => String(alert.severity || "LOW").toUpperCase() === level).length
    })).filter(item => item.value > 0);
    const categories = [...new Set(alerts.map(alert => alert.category || "OTHER"))]
      .map(name => ({ name, value: alerts.filter(alert => (alert.category || "OTHER") === name).length }))
      .sort((a, b) => b.value - a.value).slice(0, 5);
    return { days, severity, categories };
  }, [events, alerts]);

  const counts = useMemo(() => ({
    open: alerts.filter(a => a.status === "OPEN").length,
    investigating: alerts.filter(a => a.status === "INVESTIGATING").length,
    critical: alerts.filter(a => a.severity === "CRITICAL" && !["RESOLVED", "FALSE_POSITIVE"].includes(a.status)).length,
    failed: events.filter(e => e.status === "FAILED").length
  }), [alerts, events]);

  async function changeStatus(alert, nextStatus) {
    setUpdating(true);
    setError("");
    try {
      const result = await api.patch(`/alerts/${alert._id}/status`, { status: nextStatus });
      setAlerts(current => current.map(item => item._id === alert._id ? result.data.alert : item));
      setSelected(result.data.alert);
    } catch (err) {
      setError(err.response?.data?.error || "Could not update alert status");
    } finally {
      setUpdating(false);
    }
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><ShieldCheck size={21}/></span><span>Workspace Sentinel</span></div>
      <p className="nav-label">WORKSPACE</p>
      <div className="nav-item active"><Activity size={17}/> Overview</div>
      <div className="nav-item"><ShieldAlert size={17}/> Alert investigation <span className="nav-count">{counts.open}</span></div>
      <div className="nav-item"><Database size={17}/> Integrations</div>
      <div className="sidebar-bottom">
        <span className="environment-dot"/><span>DEMO ENVIRONMENT</span>
        <p>Security operations console</p>
      </div>
    </aside>

    <section className="main-content">
      <header className="topbar">
        <div><p className="eyebrow">SECURITY OPERATIONS CENTER</p><h1>Overview</h1><p className="subtitle">Monitor events, investigate detections and track response activity.</p></div>
        <button className="refresh-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? "spin" : ""}/>{loading ? "Refreshing" : "Refresh data"}</button>
      </header>

      <div className={`connection-banner ${status === "Connected" ? "connected" : "disconnected"}`}>
        <CircleDot size={14}/><span>API {status}</span><span className="banner-divider">/</span><span>Security event ingestion</span>
        <span className="banner-time">Updated {new Date().toLocaleTimeString()}</span>
      </div>
      {error && <div className="error-banner"><AlertCircle size={16}/>{error}</div>}

      <section className="metric-grid">
        <article className="metric-card"><div className="metric-top"><span>Open alerts</span><AlertTriangle size={17}/></div><strong>{counts.open}</strong><small>Require investigation</small></article>
        <article className="metric-card"><div className="metric-top"><span>Investigating</span><Search size={17}/></div><strong>{counts.investigating}</strong><small>Currently being reviewed</small></article>
        <article className="metric-card"><div className="metric-top"><span>Critical alerts</span><ShieldAlert size={17}/></div><strong>{counts.critical}</strong><small>Unresolved critical severity</small></article>
        <article className="metric-card"><div className="metric-top"><span>Failed logins</span><Activity size={17}/></div><strong>{counts.failed}</strong><small>In latest 100 events</small></article>
      </section>

      <section className="panel alerts-panel">
        <div className="panel-heading">
          <div><h2>Alert investigation</h2><p>Review detection evidence and update investigation status.</p></div>
          <span className="record-count">{visibleAlerts.length} ALERTS</span>
        </div>
        <div className="toolbar">
          <div className="search-box"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search alerts, users or IPs"/></div>
          <div className="filter-box"><Filter size={14}/><select value={filter} onChange={e => setFilter(e.target.value)}><option value="ALL">All statuses</option>{statuses.map(value => <option key={value} value={value}>{value.replace("_", " ")}</option>)}</select></div>
        </div>
        <div className="alert-layout">
          <div className="alert-list">
            {visibleAlerts.map(alert => <button key={alert._id} className={`alert-row ${selected?._id === alert._id ? "selected" : ""}`} onClick={() => setSelected(alert)}>
              <span className={severityClass(alert.severity)}>{alert.severity || "LOW"}</span>
              <span className="alert-main"><b>{alert.title}</b><small>{alert.category} · {alert.userId || "Unknown user"}</small><small>{formatDate(alert.createdAt)}</small></span>
              <span className={statusClass(alert.status)}>{(alert.status || "OPEN").replace("_", " ")}</span>
              <ChevronRight size={15}/>
            </button>)}
            {!visibleAlerts.length && <div className="empty-state"><ShieldCheck size={25}/><b>No matching alerts</b><span>Try another status filter or search term.</span></div>}
          </div>
          <aside className="detail-panel">
            {selected ? <>
              <div className="detail-heading"><div><p className="eyebrow">ALERT DETAILS</p><h3>{selected.title}</h3></div><span className={severityClass(selected.severity)}>{selected.severity}</span></div>
              <p className="detail-description">{selected.description || "No description provided."}</p>
              <dl className="detail-grid">
                <div><dt>Category</dt><dd>{selected.category}</dd></div>
                <div><dt>Status</dt><dd>{(selected.status || "OPEN").replace("_", " ")}</dd></div>
                <div><dt>User</dt><dd>{selected.userId || "—"}</dd></div>
                <div><dt>IP address</dt><dd className="mono">{selected.ipAddress || "—"}</dd></div>
                <div><dt>Created</dt><dd>{formatDate(selected.createdAt)}</dd></div>
                <div><dt>Alert ID</dt><dd className="mono">{selected._id}</dd></div>
              </dl>
              <div className="evidence-heading"><h4>Detection evidence</h4><span>REDACTED</span></div>
              <pre className="evidence">{JSON.stringify(selected.evidence || {}, null, 2)}</pre>
              <div className="timeline-heading"><h4>Investigation timeline</h4><span>{auditEntries.length} ACTIVITY ITEMS</span></div>
              <div className="timeline-list">
                {auditLoading ? <p className="timeline-empty">Loading activity…</p> : auditEntries.length ? auditEntries.map(entry => <div className="timeline-item" key={entry._id}>
                  <span className="timeline-dot"/><div><b>{entry.action.replaceAll("_", " ")}</b><small>{entry.actor || "system"} · {formatDate(entry.createdAt)}</small>
                  {entry.details?.previousStatus && <small>Status: {entry.details.previousStatus} → {entry.details.newStatus}</small>}
                  {entry.details?.decision && <small>Decision: {entry.details.decision}</small>}
                  </div>
                </div>) : <p className="timeline-empty">No investigation activity recorded yet.</p>}
              </div>
              <div className="status-actions"><p>Update investigation status</p>
                <div className="action-buttons">
                  <button disabled={updating || selected.status === "INVESTIGATING"} onClick={() => changeStatus(selected, "INVESTIGATING")}><Search size={13}/> Investigate</button>
                  <button disabled={updating || selected.status === "RESOLVED"} onClick={() => changeStatus(selected, "RESOLVED")}><Check size={13}/> Resolve</button>
                  <button disabled={updating || selected.status === "FALSE_POSITIVE"} onClick={() => changeStatus(selected, "FALSE_POSITIVE")}><XCircle size={13}/> False positive</button>
                </div>
              </div>
            </> : <div className="empty-state detail-empty"><Clock3 size={24}/><b>Select an alert</b><span>Choose an alert to inspect its evidence and response actions.</span></div>}
          </aside>
        </div>
      </section>

      <section className="analytics-grid">
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h2>Event activity · last 7 days</h2><p>Successful and failed events from the latest 100 records.</p></div><span className="record-count">EVENTS</span></div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.days} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#263649" strokeDasharray="3 3" vertical={false}/>
                <XAxis dataKey="label" tick={{ fill: "#8497aa", fontSize: 10 }} axisLine={false} tickLine={false}/>
                <YAxis allowDecimals={false} tick={{ fill: "#8497aa", fontSize: 9 }} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{ background: "#101c2a", border: "1px solid #31465a", borderRadius: 7, color: "#e5edf5", fontSize: 11 }}/>
                <Bar dataKey="successful" name="Successful" fill="#55c99c" radius={[3,3,0,0]}/>
                <Bar dataKey="failed" name="Failed" fill="#e17c82" radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend"><span><i className="legend-success"/>Successful</span><span><i className="legend-failed"/>Failed</span></div>
        </article>
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h2>Alert severity</h2><p>Distribution across loaded alerts.</p></div><span className="record-count">{alerts.length} TOTAL</span></div>
          <div className="chart-area severity-chart">
            {analytics.severity.length ? <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={analytics.severity} dataKey="value" nameKey="name" innerRadius={54} outerRadius={82} paddingAngle={3}>
                {analytics.severity.map((item, index) => <Cell key={item.name} fill={["#e17c82", "#e5a16c", "#d6bd75", "#69a9cc"][index]}/>)}
              </Pie><Tooltip contentStyle={{ background: "#101c2a", border: "1px solid #31465a", borderRadius: 7, color: "#e5edf5", fontSize: 11 }}/></PieChart>
            </ResponsiveContainer> : <div className="chart-empty">No alert data available</div>}
          </div>
          <div className="severity-breakdown">{analytics.severity.map((item, index) => <span key={item.name}><i style={{ background: ["#e17c82", "#e5a16c", "#d6bd75", "#69a9cc"][index] }}/>{item.name} <b>{item.value}</b></span>)}</div>
        </article>
      </section>

      <section className="panel category-panel">
        <div className="panel-heading"><div><h2>Top detection categories</h2><p>Most common alert categories in the loaded alert set.</p></div></div>
        <div className="category-bars">
          {analytics.categories.length ? analytics.categories.map(item => <div className="category-row" key={item.name}>
            <span>{item.name.replaceAll("_", " ")}</span><div className="category-track"><i style={{ width: `${Math.max(5, item.value / Math.max(...analytics.categories.map(x => x.value)) * 100)}%` }}/></div><b>{item.value}</b>
          </div>) : <div className="chart-empty">No detection categories available yet.</div>}
        </div>
      </section>

      <section className="panel events-panel">
        <div className="panel-heading"><div><h2>Recent security events</h2><p>Latest normalized events received from the connector.</p></div><span className="record-count">{events.length} EVENTS</span></div>
        <div className="table-wrap"><table><thead><tr><th>EVENT ID</th><th>EVENT TYPE</th><th>USER</th><th>IP ADDRESS</th><th>RESULT</th><th>TIMESTAMP</th></tr></thead><tbody>
          {events.slice(0, 12).map(event => <tr key={event.eventId}><td className="mono">{event.eventId}</td><td>{event.eventType}</td><td>{event.userId || "—"}</td><td className="mono">{event.ipAddress || "—"}</td><td><span className={event.status === "FAILED" ? "event-failed" : "event-success"}>{event.status || "RECORDED"}</span></td><td>{formatDate(event.timestamp)}</td></tr>)}
        </tbody></table>{!events.length && <div className="empty-state">No events collected yet.</div>}</div>
      </section>
      <footer>Workspace Sentinel <span>•</span> Interview demo <span>•</span> Remediation is simulation-only</footer>
    </section>
  </main>;
}
