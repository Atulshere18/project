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

  test("persists cursor only after successful ingestion", async () => {
    const lock = { owner: "worker-cursor", leaseMs: 3000 };
    lockService.acquirePollingLock.mockResolvedValue(lock);
    lockService.releasePollingLock.mockResolvedValue(undefined);
    const stateService = { get: jest.fn().mockResolvedValue("cursor-before"), save: jest.fn().mockResolvedValue(undefined) };
    const connector = { supportsCursor: true, fetchEvents: jest.fn().mockResolvedValue({ events: [{ eventId: "evt-2" }], nextCursor: "cursor-after", pagesFetched: 2, hasMore: false }) };
    ingestEvents.mockResolvedValue({ inserted: 1 });
    await runPollingOnce({ connector, stateService });
    expect(connector.fetchEvents).toHaveBeenCalledWith("cursor-before");
    expect(stateService.save).toHaveBeenCalledWith("cursor-after");
  });

  test("does not advance cursor when ingestion fails", async () => {
    const lock = { owner: "worker-cursor-fail", leaseMs: 3000 };
    lockService.acquirePollingLock.mockResolvedValue(lock);
    lockService.releasePollingLock.mockResolvedValue(undefined);
    const stateService = { get: jest.fn().mockResolvedValue("cursor-before"), save: jest.fn() };
    const connector = { supportsCursor: true, fetchEvents: jest.fn().mockResolvedValue({ events: [], nextCursor: "cursor-after" }) };
    ingestEvents.mockRejectedValue(new Error("database unavailable"));
    await expect(runPollingOnce({ connector, stateService })).rejects.toThrow("database unavailable");
    expect(stateService.save).not.toHaveBeenCalled();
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
