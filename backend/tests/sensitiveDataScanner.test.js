const { scanSensitiveData } = require("../src/detectors/sensitiveDataScanner");

describe("scanSensitiveData", () => {
  test("detects email and PAN candidates without returning matched values", () => {
    const result = scanSensitiveData("Contact jane@example.com and PAN ABCDE1234F");
    expect(result.map(item => item.type)).toEqual(expect.arrayContaining(["EMAIL", "INDIAN_PAN"]));
    expect(JSON.stringify(result)).not.toContain("jane@example.com");
  });

  test("detects password-like assignments", () => {
    const result = scanSensitiveData("password=demoSecret123");
    expect(result[0].type).toBe("PASSWORD_ASSIGNMENT");
    expect(result[0].severity).toBe("HIGH");
  });
});
