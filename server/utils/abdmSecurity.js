const SENSITIVE_KEYS = /(?:secret|password|otp|aadhaar|abha|token|private|patient|mobile|phone)/i;

function redactSensitive(value) {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) =>
      SENSITIVE_KEYS.test(key) ? [key, "[REDACTED]"] : [key, redactSensitive(child)]
    )
  );
}

function validateCallbackEnvelope(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Callback body must be a JSON object.");
  }
  const responseRequestId = body.response?.requestId;
  const acknowledgement = body.acknowledgement;
  if (responseRequestId && typeof responseRequestId !== "string") {
    throw new Error("Callback response.requestId must be a string.");
  }
  if (acknowledgement && typeof acknowledgement !== "object") {
    throw new Error("Callback acknowledgement must be an object.");
  }
  return true;
}

module.exports = { redactSensitive, validateCallbackEnvelope };
