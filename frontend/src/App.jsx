import { useEffect, useState } from "react";
import axios from "axios";
import { ShieldCheck, RefreshCw, AlertTriangle, Activity, Database, CircleDot } from "lucide-react";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

export default function App() {
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState("Connecting");
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const [health, result] = await Promise.all([api.get("/health"), api.get("/events?limit=100")]);
      setStatus(health.data.status);
      setEvents(result.data.data || []);
    } catch {
      setStatus("API unavailable");
    } finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);
  const failed = events.filter(e => e.status === "FAILED").length;

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><ShieldCheck size={25}/><span>Workspace Sentinel</span></div>
      <div className="nav active"><Activity size={17}/> Overview</div>
      <div className="nav"><AlertTriangle size={17}/> Security events</div>
      <div className="nav"><Database size={17}/> Integrations</div>
      <div className="side-note">SECURITY OPERATIONS<br/><b>DEMO ENVIRONMENT</b></div>
    </aside>
    <section className="content">
      <header><div><p className="eyebrow">SECURITY OPERATIONS CENTER</p><h1>Overview</h1><p className="muted">Workspace activity and detection status</p></div>
        <button onClick={refresh} disabled={loading}><RefreshCw size={16}/> {loading ? "Refreshing" : "Refresh"}</button>
      </header>
      <div className="status"><CircleDot size={14}/> API status: <b>{status}</b> <span>• Mock event source</span></div>
      <div className="metrics">
        <article><span>Events collected</span><strong>{events.length}</strong><small>Latest 100 events</small></article>
        <article><span>Failed logins</span><strong>{failed}</strong><small>Across displayed events</small></article>
        <article><span>Detection rules</span><strong>1</strong><small>Brute-force detector enabled</small></article>
      </div>
      <section className="panel">
        <div className="panel-head"><div><h2>Recent security events</h2><p className="muted">Normalized events collected from the configured connector</p></div><span className="pill">LIVE API DATA</span></div>
        <div className="table-wrap"><table><thead><tr><th>EVENT ID</th><th>TYPE</th><th>USER</th><th>IP ADDRESS</th><th>STATUS</th><th>TIMESTAMP</th></tr></thead>
          <tbody>{events.map(e=><tr key={e.eventId}><td className="mono">{e.eventId}</td><td>{e.eventType}</td><td>{e.userId || "—"}</td><td className="mono">{e.ipAddress || "—"}</td><td><span className={e.status === "FAILED" ? "tag danger" : "tag"}>{e.status || "RECORDED"}</span></td><td>{new Date(e.timestamp).toLocaleString()}</td></tr>)}</tbody>
        </table>{!events.length && <p className="empty">No events found. Start MongoDB and seed demo data.</p>}</div>
      </section>
      <p className="footer">Workspace Sentinel · Interview demo · Remediation actions are simulated</p>
    </section>
  </main>;
}
