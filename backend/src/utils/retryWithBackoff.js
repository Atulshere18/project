function defaultIsRetryable(error) {
  if (!error) return false;
  const status = Number(error.status || error.statusCode || error.response?.status);
  return !status || status === 408 || status === 429 || status >= 500;
}

function retryAfterMs(error) {
  const value = error?.retryAfter ?? error?.response?.headers?.["retry-after"];
  if (value === undefined) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

async function retryWithBackoff(operation, options = {}) {
  const {
    maxAttempts = 3,
    baseDelayMs = 250,
    maxDelayMs = 5000,
    sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
    random = Math.random,
    isRetryable = defaultIsRetryable
  } = options;

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts || !isRetryable(error)) throw error;
      const exponential = Math.min(maxDelayMs, baseDelayMs * (2 ** (attempt - 1)));
      const jittered = Math.floor(exponential * (0.5 + random()));
      const delay = Math.min(maxDelayMs, retryAfterMs(error) ?? jittered);
      await sleep(delay);
    }
  }
  throw lastError;
}

module.exports = { retryWithBackoff, defaultIsRetryable };
