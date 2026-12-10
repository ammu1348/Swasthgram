const abdmConfig = {
  environment: process.env.ABDM_ENV || "sandbox",
  gatewayBaseUrl: process.env.ABDM_GATEWAY_BASE_URL || "https://dev.abdm.gov.in",
  m4BaseUrl: process.env.ABDM_M4_BASE_URL || "https://apihspsbx.abdm.gov.in/v4/int",
  clientId: process.env.ABDM_CLIENT_ID || "",
  clientSecret: process.env.ABDM_CLIENT_SECRET || "",
  xCmId: process.env.ABDM_X_CM_ID || "sbx",
  bridgeId: process.env.ABDM_BRIDGE_ID || "",
  callbackUrl: process.env.ABDM_CALLBACK_URL || "",
  hipId: process.env.ABDM_HIP_ID || "",
  hiuId: process.env.ABDM_HIU_ID || "",
  timeoutMs: Number(process.env.ABDM_REQUEST_TIMEOUT_MS || 10000),
};

function assertSandboxConfiguration() {
  if (abdmConfig.environment !== "sandbox") {
    throw new Error("ABDM integration is restricted to the sandbox environment.");
  }
}

function requireGatewayCredentials() {
  assertSandboxConfiguration();
  if (!abdmConfig.clientId || !abdmConfig.clientSecret) {
    throw new Error("ABDM sandbox gateway credentials are not configured.");
  }
}

module.exports = { abdmConfig, assertSandboxConfiguration, requireGatewayCredentials };
