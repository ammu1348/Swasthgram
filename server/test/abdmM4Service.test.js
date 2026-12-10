const test = require("node:test");
const assert = require("node:assert/strict");

process.env.ABDM_ENV = "sandbox";
process.env.ABDM_M4_BASE_URL = "https://apihspsbx.abdm.gov.in/v4/int";
process.env.ABDM_GATEWAY_BASE_URL = "https://dev.abdm.gov.in";

test("M4 uses official sandbox host and sandbox guard", () => {
  const { abdmConfig, assertSandboxConfiguration } = require("../config/abdm");
  assert.equal(abdmConfig.m4BaseUrl, "https://apihspsbx.abdm.gov.in/v4/int");
  assert.doesNotThrow(assertSandboxConfiguration);
});
