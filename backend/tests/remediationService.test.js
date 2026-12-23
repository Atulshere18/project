jest.mock("../src/models/Alert", () => ({ findById: jest.fn() }));
jest.mock("../src/models/AuditLog", () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock("../src/models/RemediationRequest", () => ({
  create: jest.fn(),
  findById: jest.fn()
}));

const Alert = require("../src/models/Alert");
const AuditLog = require("../src/models/AuditLog");
const RemediationRequest = require("../src/models/RemediationRequest");
const { requestRemediation, reviewRemediation } = require("../src/services/remediationService");

describe("remediationService", () => {
  beforeEach(() => jest.clearAllMocks());

  test("creates a pending request without executing an account action", async () => {
    Alert.findById.mockResolvedValue({ _id: "507f1f77bcf86cd799439011", userId: "user-7" });
    RemediationRequest.create.mockResolvedValue({ _id: "req-1", status: "PENDING_APPROVAL" });
    const result = await requestRemediation({
      alertId: "507f1f77bcf86cd799439011",
      action: "TEMPORARY_LOCK",
      reason: "Repeated failed logins from one IP",
      actor: "analyst"
    });
    expect(result.status).toBe("PENDING_APPROVAL");
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({ action: "REMEDIATION_REQUESTED" }));
  });

  test("rejects short reasons", async () => {
    await expect(requestRemediation({
      alertId: "507f1f77bcf86cd799439011", action: "TEMPORARY_LOCK", reason: "bad"
    })).rejects.toMatchObject({ statusCode: 400 });
  });

  test("approval records simulation, not real execution", async () => {
    const request = {
      _id: "req-1", alertId: "alert-1", targetUserId: "user-7",
      action: "TEMPORARY_LOCK", status: "PENDING_APPROVAL",
      save: jest.fn().mockResolvedValue(undefined),
      toObject: jest.fn().mockReturnValue({ status: "SIMULATED" })
    };
    RemediationRequest.findById.mockResolvedValue(request);
    const result = await reviewRemediation({ requestId: "507f1f77bcf86cd799439011", decision: "APPROVE", actor: "admin-1" });
    expect(request.status).toBe("SIMULATED");
    expect(request.save).toHaveBeenCalled();
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({ action: "REMEDIATION_SIMULATED" }));
    expect(result.status).toBe("SIMULATED");
  });

  test("prevents reviewing a request twice", async () => {
    RemediationRequest.findById.mockResolvedValue({ status: "SIMULATED" });
    await expect(reviewRemediation({
      requestId: "507f1f77bcf86cd799439011", decision: "APPROVE"
    })).rejects.toMatchObject({ statusCode: 409 });
  });
});
