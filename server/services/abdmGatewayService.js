const crypto = require("crypto");
const { abdmConfig, assertSandboxConfiguration, requireGatewayCredentials } = require("../config/abdm");

let sessionCache = null;

function createRequestId() {
  return crypto.randomUUID();
}

function createTimestamp() {
  return new Date().toISOString();
}

function getGatewayHeaders(requestId = createRequestId()) {
  return {
    "REQUEST-ID": requestId,
    TIMESTAMP: createTimestamp(),
    "X-CM-ID": abdmConfig.xCmId,
  };
}

async function fetchWithTimeout(url, options, timeoutMs = abdmConfig.timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function createGatewaySession(fetchImpl = fetch) {
  assertSandboxConfiguration();
  requireGatewayCredentials();

  if (sessionCache && sessionCache.expiresAt > Date.now()) {
    return sessionCache;
  }

  const requestId = createRequestId();
  const response = await fetchImpl(`${abdmConfig.gatewayBaseUrl}/api/hiecm/gateway/v3/sessions`, {
    method: "POST",
    headers: {
      ...getGatewayHeaders(requestId),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      clientId: abdmConfig.clientId,
      clientSecret: abdmConfig.clientSecret,
      grantType: "client_credentials",
    }),
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`ABDM gateway session failed with HTTP ${response.status}`);
  }
  if (!body?.accessToken) {
    throw new Error("ABDM gateway session returned no access token.");
  }

  sessionCache = {
    accessToken: body.accessToken,
    expiresIn: body.expiresIn,
    expiresAt: Date.now() + (Number(body.expiresIn || 1200) * 1000),
  };
  return sessionCache;
}

async function abdmGatewayRequest(method, path, { body, headers = {}, fetchImpl = fetch } = {}) {
  const session = await createGatewaySession(fetchImpl);
  const requestId = createRequestId();
  const response = await fetchImpl(`${abdmConfig.gatewayBaseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      ...getGatewayHeaders(requestId),
      ...headers,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const responseBody = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, body: responseBody, requestId };
}

function clearSessionCache() {
  sessionCache = null;
}

async function getBridgeServices() {
  return abdmGatewayRequest("GET", "/api/hiecm/gateway/v3/bridge-services");
}

async function getBridgeService(serviceId) {
  if (!serviceId) throw new Error("serviceId is required.");
  return abdmGatewayRequest("GET", `/api/hiecm/gateway/v3/bridge-service/serviceId/${encodeURIComponent(serviceId)}`);
}

async function updateBridgeUrl(url) {
  if (!url) throw new Error("callback URL is required.");
  return abdmGatewayRequest("PATCH", "/api/hiecm/gateway/v3/bridge/url", { body: { url } });
}

module.exports = {
  createRequestId,
  createTimestamp,
  getGatewayHeaders,
  fetchWithTimeout,
  createGatewaySession,
  abdmGatewayRequest,
  clearSessionCache,
  getBridgeServices,
  getBridgeService,
  updateBridgeUrl,
};
