const test = require("node:test");
const assert = require("node:assert/strict");
const { redactSensitive, validateCallbackEnvelope } = require("../utils/abdmSecurity");

test("ABDM security redacts sensitive fields recursively", () => {
  const result = redactSensitive({
    requestId: "safe-id",
    profile: { abhaAddress: "hidden", name: "Visible" },
  });
  assert.equal(result.profile.abhaAddress, "[REDACTED]");
  assert.equal(result.profile.name, "Visible");
});

test("callback envelopes require a JSON object", () => {
  assert.throws(() => validateCallbackEnvelope(null), /JSON object/);
  assert.doesNotThrow(() => validateCallbackEnvelope({
    response: { requestId: "550e8400-e29b-41d4-a716-446655440000" },
  }));
});
