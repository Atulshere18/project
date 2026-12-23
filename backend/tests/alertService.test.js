jest.mock("../src/models/Alert", () => ({
  find: jest.fn(),
  findById: jest.fn()
}));
jest.mock("../src/models/AuditLog", () => ({ create: jest.fn() }));

const Alert = require("../src/models/Alert");
const AuditLog = require("../src/models/AuditLog");
const { listAlerts, updateAlertStatus } = require("../src/services/alertService");

describe("alertService", () => {
  beforeEach(() => jest.clearAllMocks());

  test("lists alerts with a bounded limit", async () => {
    const lean = jest.fn().mockResolvedValue([{ _id: "a1" }]);
    const limit = jest.fn().mockReturnValue({ lean });
    const sort = jest.fn().mockReturnValue({ limit });
    Alert.find.mockReturnValue({ sort });
    const result = await listAlerts({ limit: 999 });
    expect(limit).toHaveBeenCalledWith(200);
    expect(result).toHaveLength(1);
  });

  test("rejects unsupported status filters", async () => {
    await expect(listAlerts({ status: "DELETED" })).rejects.toMatchObject({ statusCode: 400 });
  });

  test("updates status and writes an audit record", async () => {
    const alert = {
      _id: "alert-1",
      status: "OPEN",
      save: jest.fn().mockResolvedValue(undefined),
      toObject: jest.fn().mockReturnValue({ _id: "alert-1", status: "RESOLVED" })
    };
    Alert.findById.mockResolvedValue(alert);
    AuditLog.create.mockResolvedValue({});
    await updateAlertStatus({ alertId: "alert-1", status: "RESOLVED", actor: "tester" });
    expect(alert.save).toHaveBeenCalled();
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      actor: "tester",
      action: "ALERT_STATUS_CHANGED",
      details: { previousStatus: "OPEN", newStatus: "RESOLVED" }
    }));
  });

  test("returns 404 for unknown alert", async () => {
    Alert.findById.mockResolvedValue(null);
    await expect(updateAlertStatus({ alertId: "missing", status: "RESOLVED" }))
      .rejects.toMatchObject({ statusCode: 404 });
  });
});
