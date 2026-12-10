const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

process.env.ABDM_ENV = "sandbox";
process.env.ABDM_GATEWAY_BASE_URL = "https://dev.abdm.gov.in";
process.env.ABDM_CLIENT_ID = "test-client";
process.env.ABDM_CLIENT_SECRET = "test-secret";
process.env.ABDM_X_CM_ID = "sbx";

const gateway = require("../services/abdmGatewayService");

test("gateway header helpers create UUID and UTC timestamp", () => {
  const requestId = gateway.createRequestId();
  assert.match(requestId, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.match(gateway.createTimestamp(), /^\d{4}-\d{2}-\d{2}T.*Z$/);
  const headers = gateway.getGatewayHeaders(requestId);
  assert.equal(headers["REQUEST-ID"], requestId);
  assert.equal(headers["X-CM-ID"], "sbx");
});
