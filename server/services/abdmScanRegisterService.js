const crypto = require("crypto");
const gateway = require("./abdmGatewayService");
const AbdmScanRegister = require("../models/AbdmScanRegister");
const AbdmAudit = require("../models/AbdmAudit");
const User = require("../models/User");
const { assertSandboxConfiguration } = require("../config/abdm");

function hashIdentity(value) {
  if (!value) return undefined;
  return crypto.createHash("sha256").update(String(value).trim().toLowerCase()).digest("hex");
}

function validateProfileShare(body) {
  if (body?.intent !== "PROFILE_SHARE") {
    throw new Error("intent must be PROFILE_SHARE.");
  }
  if (!body?.metaData?.hipId || !body?.metaData?.context) {
    throw new Error("metaData.hipId and metaData.context are required.");
  }
  if (!body?.profile?.patient?.abhaAddress) {
    throw new Error("profile.patient.abhaAddress is required.");
  }
  if (!body.profile.patient.name || !body.profile.patient.gender || !body.profile.patient.yearOfBirth) {
    throw new Error("Patient name, gender and yearOfBirth are required.");
  }
  return true;
}

async function linkOrFindExistingUser(profile, ownerId) {
  const abhaAddressHash = hashIdentity(profile?.abhaAddress);
  const abhaNumberHash = hashIdentity(profile?.abhaNumber);

  let user = null;
  if (ownerId) {
    user = await User.findById(ownerId);
  }

  if (!user && abhaAddressHash) {
    user = await User.findOne({ "abdm.abhaAddressHash": abhaAddressHash });
  }

  return { user, abhaAddressHash, abhaNumberHash };
}

async function submitOnShare(body) {
  assertSandboxConfiguration();
  if (!body?.acknowledgement && !body?.error) {
    throw new Error("acknowledgement or error is required.");
  }
  if (!body?.response?.requestId) {
    throw new Error("response.requestId is required.");
  }
  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/patient-share/v3/on-share",
    { body }
  );
}

async function recordShareCallback({ body, headers, requestId }) {
  validateProfileShare(body);
  const patient = body.profile.patient;
  const abhaAddressHash = hashIdentity(patient.abhaAddress);
  const abhaNumberHash = hashIdentity(patient.abhaNumber);
  const hipId = headers["x-hip-id"] || body.metaData.hipId;

  const existing = await AbdmScanRegister.findOne({
    hipId,
    context: body.metaData.context,
    abhaAddressHash,
  });
  if (existing) {
    existing.status = "DUPLICATE";
    if (requestId && !existing.requestId) existing.requestId = requestId;
    await existing.save();
    await AbdmAudit.create({
      module: "scan-register",
      requestId,
      transactionId: existing.transactionId,
      direction: "inbound",
      status: "DUPLICATE",
      metadata: { hipId, context: body.metaData.context },
    }).catch((error) => {
      if (error?.code !== 11000) throw error;
    });
    return { transaction: existing, duplicate: true };
  }

  const transaction = await AbdmScanRegister.create({
    hipId,
    context: body.metaData.context,
    requestId,
    status: "RECEIVED",
    abhaAddressHash,
    abhaNumberHash,
  });
  await AbdmAudit.create({
    module: "scan-register",
    requestId,
    direction: "inbound",
    status: "RECEIVED",
    metadata: { hipId, context: body.metaData.context },
  }).catch((error) => {
    if (error?.code !== 11000) throw error;
  });
  return { transaction, duplicate: false };
}

module.exports = {
  hashIdentity,
  validateProfileShare,
  linkOrFindExistingUser,
  submitOnShare,
  recordShareCallback,
};
