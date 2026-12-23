async function sendSlackAlert(alert) {
  const token = process.env.SLACK_BOT_TOKEN;
  const channel = process.env.SLACK_CHANNEL_ID;
  if (!token || !channel) return { sent: false, reason: "slack_not_configured" };

  const message = [
    `*${alert.title}*`,
    `Severity: ${alert.severity}`,
    `Category: ${alert.category}`,
    alert.description,
    alert.userId ? `User: ${alert.userId}` : null,
    alert.ipAddress ? `IP: ${alert.ipAddress}` : null
  ].filter(Boolean).join("\n");

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8"
    },
    body: JSON.stringify({ channel, text: message })
  });

  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(`Slack notification failed: ${payload.error || response.status}`);
  }
  return { sent: true, channel: payload.channel, timestamp: payload.ts };
}

module.exports = { sendSlackAlert };
