const { abdmConfig, assertSandboxConfiguration } = require("../config/abdm");
const gateway = require("./abdmGatewayService");

async function m4Request(method, path, { body, hprToken, headers = {}, fetchImpl = fetch } = {}) {
  assertSandboxConfiguration();
  const session = await gateway.createGatewaySession(fetchImpl);
  const requestId = gateway.createRequestId();
  const response = await fetchImpl(`${abdmConfig.m4BaseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      ...gateway.getGatewayHeaders(requestId),
      ...(hprToken ? { "x-hprid-auth": hprToken } : {}),
      ...headers,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const responseBody = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, body: responseBody, requestId };
}

module.exports = { m4Request };
