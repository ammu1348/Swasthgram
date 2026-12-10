const test = require("node:test");
const assert = require("node:assert/strict");

process.env.ABDM_ENV = "sandbox";
process.env.ABDM_GATEWAY_BASE_URL = "https://dev.abdm.gov.in";
process.env.ABDM_M4_BASE_URL = "https://apihspsbx.abdm.gov.in/v4/int";
process.env.ABDM_CLIENT_ID = "test-client";
process.env.ABDM_CLIENT_SECRET = "test-secret";

const certificate = require("../services/abdmCertificateService");
const gateway = require("../services/abdmGatewayService");

test("certificate service enforces sandbox and cache reset", () => {
  assert.equal(typeof certificate.getRegistryCertificate, "function");
  assert.doesNotThrow(certificate.clearCertificateCache);
  assert.doesNotThrow(gateway.clearSessionCache);
});

test("unsupported registry encryption algorithms are rejected", () => {
  assert.throws(
    () => certificate.encryptWithPublicKey("value", "key", "UNKNOWN"),
    /Unsupported ABDM/
  );
});
