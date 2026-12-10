const test = require("node:test");
const assert = require("node:assert/strict");
const scanRegister = require("../services/abdmScanRegisterService");

test("scan-register profile shares require PROFILE_SHARE and patient identity", () => {
  assert.throws(
    () => scanRegister.validateProfileShare({ intent: "PAYMENT_SHARE" }),
    /PROFILE_SHARE/
  );
  assert.throws(
    () => scanRegister.validateProfileShare({
      intent: "PROFILE_SHARE",
      metaData: { hipId: "HIP_TEST", context: "COUNTER_TEST" },
      profile: { patient: { name: "Test", gender: "O", yearOfBirth: "1990" } },
    }),
    /abhaAddress/
  );
});

test("scan-register identity hashes are stable and never return raw identifiers", () => {
  const hash = scanRegister.hashIdentity("Patient@Sbx");
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(hash, scanRegister.hashIdentity("patient@sbx"));
  assert.equal(scanRegister.hashIdentity(""), undefined);
});

test("scan-register on-share requires acknowledged or failed response and correlation", async () => {
  await assert.rejects(
    scanRegister.submitOnShare({}),
    /acknowledgement or error/
  );
  await assert.rejects(
    scanRegister.submitOnShare({ acknowledgement: { status: "SUCCESS" } }),
    /response.requestId/
  );
});
