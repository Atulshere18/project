const patterns = {
  EMAIL: /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,
  INDIAN_PAN: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  PASSWORD_ASSIGNMENT: /password\s*[:=]\s*["']?[^"'\s,;]+/gi,
  PHONE: /(?:\+91[- ]?)?[6-9]\d{9}/g
};

function scanSensitiveData(input = "") {
  const findings = [];
  for (const [type, regex] of Object.entries(patterns)) {
    regex.lastIndex = 0;
    const matches = input.match(regex) || [];
    if (matches.length) findings.push({
      type,
      count: matches.length,
      severity: type === "PASSWORD_ASSIGNMENT" ? "HIGH" : "MEDIUM",
      redacted: true
    });
  }
  return findings;
}

module.exports = { scanSensitiveData };
