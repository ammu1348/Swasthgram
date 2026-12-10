const gateway = require("./abdmGatewayService");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const AbdmAudit = require("../models/AbdmAudit");
const { abdmConfig, assertSandboxConfiguration } = require("../config/abdm");

function requirePhrAuthToken(req) {
  const token = req.headers["x-auth-token"];
  if (!token) throw new Error("X-AUTH-TOKEN is required for this ABDM operation.");
  return token;
}

async function sharePatientRecords({ hiuId, phrToken, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  const result = await gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/patient-record/v3/share",
    {
      body,
      headers: {
        "X-HIU-ID": hiuId,
        "X-AUTH-TOKEN": `Bearer ${phrToken.replace(/^Bearer\s+/i, "")}`,
      },
    }
  );

  await AbdmAudit.create({
    module: "record-share",
    requestId: result.requestId,
    transactionId: body?.transactionId,
    direction: "outbound",
    status: result.ok ? "SUBMITTED" : "FAILED",
    metadata: { hiuId, httpStatus: result.status },
  });

  return result;
}

async function replyToShare({ hiuId, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/patient-record/v3/on-share",
    { body, headers: { "X-HIU-ID": hiuId } }
  );
}

async function notifyTransfer({ hiuId, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/patient-record/v3/notify",
    { body, headers: { "X-HIU-ID": hiuId } }
  );
}

async function getAuditHistory({ token, limit, offset, startDate, endDate }) {
  assertSandboxConfiguration();
  const params = new URLSearchParams();
  if (limit !== undefined) params.set("limit", String(limit));
  if (offset !== undefined) params.set("offset", String(offset));
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  const suffix = params.size ? `?${params.toString()}` : "";

  return gateway.abdmGatewayRequest(
    "GET",
    `/api/hiecm/patient-record/v3/audit-history${suffix}`,
    { headers: { "X-AUTH-TOKEN": `Bearer ${token.replace(/^Bearer\s+/i, "")}` } }
  );
}

async function recordInboundCallback({ moduleStatus, transactionId, requestId, status, metadata = {}, direction = "inbound" }) {
  if (!transactionId) throw new Error("A transactionId is required.");

  const existing = await AbdmRecordShare.findOne({ transactionId });
  if (existing && requestId && existing.callbackRequestIds.includes(requestId)) {
    return { record: existing, duplicate: true };
  }

  const record = existing || await AbdmRecordShare.create({
    direction,
    transactionId,
    status: moduleStatus,
  });

  record.status = moduleStatus;
  if (requestId && !record.callbackRequestIds.includes(requestId)) {
    record.callbackRequestIds.push(requestId);
  }
  if (status) record.status = status;
  await record.save();

  await AbdmAudit.create({
    module: "record-share",
    requestId,
    transactionId,
    direction,
    status: moduleStatus,
    metadata,
  }).catch((error) => {
    if (error?.code !== 11000) throw error;
  });

  return { record, duplicate: false };
}

module.exports = {
  requirePhrAuthToken,
  sharePatientRecords,
  replyToShare,
  notifyTransfer,
  getAuditHistory,
  recordInboundCallback,
  abdmConfig,
};
