function createRestSecurityConnector({
  endpoint = process.env.SECURITY_API_URL,
  token = process.env.SECURITY_API_TOKEN,
  fetchImpl = global.fetch,
  maxPages = Number(process.env.SECURITY_API_MAX_PAGES || 10)
} = {}) {
  if (!endpoint || !token) throw new Error("SECURITY_API_URL and SECURITY_API_TOKEN are required");
  const baseUrl = new URL(endpoint);
  if (baseUrl.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("Security API endpoint must use HTTPS in production");
  }

  return {
    supportsCursor: true,
    async fetchEvents(initialCursor = null) {
      const events = [];
      let cursor = initialCursor;
      let pagesFetched = 0;

      while (pagesFetched < maxPages) {
        const url = new URL(baseUrl.toString());
        if (cursor) url.searchParams.set("cursor", cursor);
        const response = await fetchImpl(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json"
          },
          signal: AbortSignal.timeout(Number(process.env.SECURITY_API_TIMEOUT_MS || 15000))
        });

        if (!response.ok) {
          const error = new Error(`Security API returned HTTP ${response.status}`);
          error.status = response.status;
          const retryAfter = response.headers?.get?.("retry-after");
          if (retryAfter) error.retryAfter = retryAfter;
          throw error;
        }

        const payload = await response.json();
        if (!payload || !Array.isArray(payload.events)) {
          throw new Error("Security API response must contain an events array");
        }
        events.push(...payload.events);
        pagesFetched += 1;

        const nextCursor = payload.next_cursor ?? null;
        if (!nextCursor) {
          return { events, nextCursor: cursor, pagesFetched, hasMore: false };
        }
        if (nextCursor === cursor) throw new Error("Security API returned a repeated pagination cursor");
        cursor = String(nextCursor);
      }

      return { events, nextCursor: cursor, pagesFetched, hasMore: true };
    }
  };
}

module.exports = { createRestSecurityConnector };
