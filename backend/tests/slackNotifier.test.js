const { sendSlackAlert } = require("../src/integrations/slackNotifier");

describe("sendSlackAlert", () => {
  const oldToken = process.env.SLACK_BOT_TOKEN;
  const oldChannel = process.env.SLACK_CHANNEL_ID;
  const oldFetch = global.fetch;

  afterEach(() => {
    if (oldToken === undefined) delete process.env.SLACK_BOT_TOKEN;
    else process.env.SLACK_BOT_TOKEN = oldToken;
    if (oldChannel === undefined) delete process.env.SLACK_CHANNEL_ID;
    else process.env.SLACK_CHANNEL_ID = oldChannel;
    global.fetch = oldFetch;
    jest.clearAllMocks();
  });

  test("skips cleanly when Slack is not configured", async () => {
    delete process.env.SLACK_BOT_TOKEN;
    delete process.env.SLACK_CHANNEL_ID;
    global.fetch = jest.fn();
    await expect(sendSlackAlert({ title: "Test" })).resolves.toEqual({
      sent: false, reason: "slack_not_configured"
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("sends a message through Slack chat.postMessage", async () => {
    process.env.SLACK_BOT_TOKEN = "xoxb-test";
    process.env.SLACK_CHANNEL_ID = "C123";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true, json: async () => ({ ok: true, channel: "C123", ts: "123.456" })
    });

    await expect(sendSlackAlert({
      title: "Possible brute-force login", severity: "HIGH",
      category: "BRUTE_FORCE", description: "5 failed attempts"
    })).resolves.toMatchObject({ sent: true, channel: "C123" });

    expect(global.fetch).toHaveBeenCalledWith(
      "https://slack.com/api/chat.postMessage",
      expect.objectContaining({ method: "POST" })
    );
  });

  test("surfaces Slack API errors to the caller", async () => {
    process.env.SLACK_BOT_TOKEN = "xoxb-test";
    process.env.SLACK_CHANNEL_ID = "C123";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true, json: async () => ({ ok: false, error: "channel_not_found" })
    });
    await expect(sendSlackAlert({ title: "Test" })).rejects.toThrow("channel_not_found");
  });
});
