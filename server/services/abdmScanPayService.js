const gateway = require("./abdmGatewayService");
const AbdmScanPay = require("../models/AbdmScanPay");
const AbdmAudit = require("../models/AbdmAudit");
const { assertSandboxConfiguration } = require("../config/abdm");

const PAYMENT_STATUSES = new Set([
  "SUCCESS",
  "CANCELED",
  "PENDING",
  "FAIL",
  "REFUND_INITIATED",
  "REFUND_SUCCESS",
]);

function requirePhrAuthToken(req) {
  const token = req.headers["x-auth-token"];
  if (!token) throw new Error("X-AUTH-TOKEN is required for this ABDM operation.");
  return token;
}

function normalizeBearerToken(token) {
  return token.replace(/^Bearer\s+/i, "");
}

function validatePaymentStatus(status) {
  if (!PAYMENT_STATUSES.has(status)) {
    throw new Error("Unsupported scan-pay payment status.");
  }
  return status;
}

async function shareOpenOrder({ hiuId, phrToken, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  const result = await gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/share/open-order",
    {
      body,
      headers: {
        "X-HIU-ID": hiuId,
        "X-AUTH-TOKEN": `Bearer ${normalizeBearerToken(phrToken)}`,
      },
    }
  );

  await AbdmAudit.create({
    module: "scan-pay",
    requestId: result.requestId,
    direction: "outbound",
    status: result.ok ? "OPEN_ORDER_SUBMITTED" : "FAILED",
    metadata: { hiuId, httpStatus: result.status },
  });
  return result;
}

async function submitOpenOrders({ body }) {
  assertSandboxConfiguration();
  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/on-share/open-order",
    { body }
  );
}

async function selectPayment({ hiuId, phrToken, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/selection",
    {
      body,
      headers: {
        "X-HIU-ID": hiuId,
        "X-AUTH-TOKEN": `Bearer ${normalizeBearerToken(phrToken)}`,
      },
    }
  );
}

async function submitPaymentBundle({ body }) {
  assertSandboxConfiguration();
  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/on-selection",
    { body }
  );
}

async function queryOrderStatus({ hiuId, phrToken, body }) {
  assertSandboxConfiguration();
  if (!hiuId) throw new Error("X-HIU-ID is required.");

  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/scan-pay/order-status",
    {
      body,
      headers: {
        "X-HIU-ID": hiuId,
        "X-AUTH-TOKEN": `Bearer ${normalizeBearerToken(phrToken)}`,
      },
    }
  );
}

async function notifyPayment({ hipId, body }) {
  assertSandboxConfiguration();
  if (!hipId) throw new Error("X-HIP-ID is required.");
  return gateway.abdmGatewayRequest(
    "POST",
    "/api/hiecm/scan-gateway/v3/patient/scan-pay/notify",
    { body, headers: { "X-HIP-ID": hipId } }
  );
}

async function getPaymentDetails({ phrToken, status, limit, offset, startDate, endDate }) {
  assertSandboxConfiguration();
  if (!status || !limit || !startDate || !endDate || offset === undefined) {
    throw new Error("status, limit, startDate, endDate and offset are required.");
  }
  if (status !== "ALL") validatePaymentStatus(status);

  const params = new URLSearchParams({
    status,
    limit: String(limit),
    offset: String(offset),
    startDate,
    endDate,
  });
  return gateway.abdmGatewayRequest(
    "GET",
    `/api/hiecm/scan-gateway/v3/patient/scan-pay/details?${params.toString()}`,
    { headers: { "X-AUTH-TOKEN": `Bearer ${normalizeBearerToken(phrToken)}` } }
  );
}

async function updateScanPayVersion({ body }) {
  assertSandboxConfiguration();
  return gateway.abdmGatewayRequest(
    "PATCH",
    "/api/hiecm/gateway/v3/scanPay/updateVersion",
    { body }
  );
}

module.exports = {
  PAYMENT_STATUSES,
  requirePhrAuthToken,
  validatePaymentStatus,
  shareOpenOrder,
  submitOpenOrders,
  selectPayment,
  submitPaymentBundle,
  queryOrderStatus,
  notifyPayment,
  getPaymentDetails,
  updateScanPayVersion,
};
