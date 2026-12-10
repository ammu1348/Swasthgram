const { abdmConfig, assertSandboxConfiguration } = require("../config/abdm");
const gateway = require("./abdmGatewayService");
const crypto = require("crypto");

let certificateCache = null;

async function getRegistryCertificate(fetchImpl = fetch) {
  assertSandboxConfiguration();
  if (certificateCache && certificateCache.expiresAt > Date.now()) {
    return certificateCache;
  }

  const session = await gateway.createGatewaySession(fetchImpl);
  const requestId = gateway.createRequestId();
  const response = await gateway.fetchWithTimeout(
    `${abdmConfig.m4BaseUrl}/api/v1/auth/cert`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        ...gateway.getGatewayHeaders(requestId),
      },
    }
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(`ABDM certificate fetch failed with HTTP ${response.status}`);
  }

  const publicKey = body.publicKey || body.certificate || body.key;
  const cryptoAlg = body.cryptoAlg || body.encryptionAlgorithm || "RSA/ECB/PKCS1Padding";
  const validityMs = Number(body.validityMs || 30 * 60 * 1000);
  if (!publicKey) {
    throw new Error("ABDM certificate response did not include a public key.");
  }

  certificateCache = {
    publicKey,
    cryptoAlg,
    expiresAt: Date.now() + validityMs,
  };
  return certificateCache;
}

function clearCertificateCache() {
  certificateCache = null;
}

function encryptWithPublicKey(value, publicKey, cryptoAlg = "RSA/ECB/PKCS1Padding") {
  if (!value) throw new Error("Value to encrypt is required.");
  if (!publicKey) throw new Error("Public key is required.");
  if (cryptoAlg !== "RSA/ECB/PKCS1Padding") {
    throw new Error(`Unsupported ABDM public-key algorithm: ${cryptoAlg}`);
  }
  return crypto.publicEncrypt(
    { key: publicKey, padding: crypto.constants.RSA_PKCS1_PADDING },
    Buffer.from(String(value), "utf8")
  ).toString("base64");
}

module.exports = { getRegistryCertificate, clearCertificateCache, encryptWithPublicKey };
