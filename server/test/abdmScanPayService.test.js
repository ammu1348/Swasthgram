const test = require("node:test");
const assert = require("node:assert/strict");
const scanPay = require("../services/abdmScanPayService");

test("scan-pay PHR auth requires a separate ABDM PHR token", () => {
  assert.throws(
    () => scanPay.requirePhrAuthToken({ headers: {} }),
    /X-AUTH-TOKEN/
  );
  assert.equal(
    scanPay.requirePhrAuthToken({ headers: { "x-auth-token": "Bearer phr-token" } }),
    "Bearer phr-token"
  );
});

test("scan-pay rejects unsupported payment statuses", () => {
  assert.throws(
    () => scanPay.validatePaymentStatus("UNKNOWN"),
    /Unsupported scan-pay payment status/
  );
  assert.equal(scanPay.validatePaymentStatus("SUCCESS"), "SUCCESS");
});

test("scan-pay HIP, PHR and details operations require identifiers or filters", async () => {
  await assert.rejects(
    scanPay.notifyPayment({ hipId: "", body: {} }),
    /X-HIP-ID/
  );
  await assert.rejects(
    scanPay.shareOpenOrder({ hiuId: "", phrToken: "token", body: {} }),
    /X-HIU-ID/
  );
  await assert.rejects(
    scanPay.getPaymentDetails({
      phrToken: "token",
      status: "SUCCESS",
      limit: undefined,
      offset: 0,
      startDate: "2026-01-01T00:00:00.000Z",
      endDate: "2026-12-31T00:00:00.000Z",
    }),
    /status, limit/
  );
});
