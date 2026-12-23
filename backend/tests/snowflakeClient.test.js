const { validateReadOnlyQuery } = require("../src/integrations/snowflakeClient");

describe("validateReadOnlyQuery", () => {
  test("accepts a single SELECT query", () => {
    expect(validateReadOnlyQuery("SELECT CURRENT_USER()")).toBe("SELECT CURRENT_USER()");
  });

  test("removes a single trailing semicolon", () => {
    expect(validateReadOnlyQuery("SELECT 1;")).toBe("SELECT 1");
  });

  test("rejects empty input", () => {
    expect(() => validateReadOnlyQuery(" ")).toThrow("SQL query is required");
  });

  test("rejects non-SELECT statements", () => {
    expect(() => validateReadOnlyQuery("DELETE FROM USERS")).toThrow("Only SELECT statements are allowed");
  });

  test("rejects multiple statements", () => {
    expect(() => validateReadOnlyQuery("SELECT 1; SELECT 2")).toThrow("Only one SQL statement is allowed");
  });

  test("rejects prohibited operations in a SELECT payload", () => {
    expect(() => validateReadOnlyQuery("SELECT 1; DROP TABLE USERS")).toThrow("Only one SQL statement is allowed");
    expect(() => validateReadOnlyQuery("SELECT * FROM USERS WHERE x = (DELETE FROM USERS)")).toThrow("prohibited SQL operation");
  });
});
