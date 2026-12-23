jest.mock("../src/services/pollingLockService", () => ({
  acquirePollingLock: jest.fn(),
  renewPollingLock: jest.fn(),
  releasePollingLock: jest.fn()
}));
jest.mock("../src/services/eventService", () => ({ ingestEvents: jest.fn() }));

const lockService = require("../src/services/pollingLockService");
const { ingestEvents } = require("../src/services/eventService");
const { runPollingOnce } = require("../src/jobs/pollingJob");

describe("runPollingOnce", () => {
  beforeEach(() => jest.clearAllMocks());

  test("skips when another worker owns the lock", async () => {
    lockService.acquirePollingLock.mockResolvedValue(null);
    const connector = { fetchEvents: jest.fn() };
    const result = await runPollingOnce({ connector });
    expect(result).toEqual({ skipped: true, reason: "lock_held" });
    expect(connector.fetchEvents).not.toHaveBeenCalled();
  });

  test("acquires lock, ingests events and releases lock", async () => {
    const lock = { owner: "worker-1", leaseMs: 3000 };
    lockService.acquirePollingLock.mockResolvedValue(lock);
    lockService.releasePollingLock.mockResolvedValue(undefined);
    const events = [{ eventId: "evt-1" }];
    const connector = { fetchEvents: jest.fn().mockResolvedValue(events) };
    ingestEvents.mockResolvedValue({ inserted: 1 });
    const result = await runPollingOnce({ connector });
    expect(result).toEqual({ inserted: 1 });
    expect(ingestEvents).toHaveBeenCalledWith(events);
    expect(lockService.releasePollingLock).toHaveBeenCalledWith(lock);
  });

  test("releases lock when polling fails", async () => {
    const lock = { owner: "worker-2", leaseMs: 3000 };
    lockService.acquirePollingLock.mockResolvedValue(lock);
    lockService.releasePollingLock.mockResolvedValue(undefined);
    const connector = { fetchEvents: jest.fn().mockRejectedValue(Object.assign(new Error("bad request"), { status: 400 })) };
    await expect(runPollingOnce({ connector })).rejects.toThrow("bad request");
    expect(lockService.releasePollingLock).toHaveBeenCalledWith(lock);
  });
});
