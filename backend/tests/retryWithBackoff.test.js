const { retryWithBackoff } = require("../src/utils/retryWithBackoff");

describe("retryWithBackoff", () => {
  test("retries a transient failure and then succeeds", async () => {
    const operation = jest.fn().mockRejectedValueOnce({ status: 503 }).mockResolvedValue("ok");
    const sleep = jest.fn().mockResolvedValue(undefined);
    await expect(retryWithBackoff(operation, { sleep, random: () => 0, baseDelayMs: 100 })).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(50);
  });

  test("does not retry a non-retryable client error", async () => {
    const operation = jest.fn().mockRejectedValue({ status: 400 });
    await expect(retryWithBackoff(operation, { sleep: jest.fn() })).rejects.toMatchObject({ status: 400 });
    expect(operation).toHaveBeenCalledTimes(1);
  });

  test("stops after maximum attempts", async () => {
    const operation = jest.fn().mockRejectedValue(new Error("network down"));
    await expect(retryWithBackoff(operation, { maxAttempts: 3, sleep: jest.fn().mockResolvedValue(undefined) })).rejects.toThrow("network down");
    expect(operation).toHaveBeenCalledTimes(3);
  });
});
