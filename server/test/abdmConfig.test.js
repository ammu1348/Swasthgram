const test = require("node:test");
const assert = require("node:assert/strict");

test("ABDM config defaults to official sandbox endpoints", () => {
  delete require.cache[require.resolve("../config/abdm")];
  process.env.ABDM_ENV = "sandbox";
  process.env.ABDM_GATEWAY_BASE_URL = "https://dev.abdm.gov.in";
  process.env.ABDM_M4_BASE_URL = "https://apihspsbx.abdm.gov.in/v4/int";
  process.env.ABDM_X_CM_ID = "sbx";

  const { abdmConfig, assertSandboxConfiguration } = require("../config/abdm");

  assert.equal(abdmConfig.environment, "sandbox");
  assert.equal(abdmConfig.gatewayBaseUrl, "https://dev.abdm.gov.in");
  assert.equal(abdmConfig.m4BaseUrl, "https://apihspsbx.abdm.gov.in/v4/int");
  assert.equal(abdmConfig.xCmId, "sbx");
  assert.doesNotThrow(assertSandboxConfiguration);
});
