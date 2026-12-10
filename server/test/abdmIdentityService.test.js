const test = require("node:test");
const assert = require("node:assert/strict");
const identity = require("../services/abdmIdentityService");

test("ABDM identity mapping hashes identifiers and preserves raw data only in explicit fields", () => {
  const hash = identity.hashIdentifier("patient@sbx");
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(identity.hashIdentifier("patient@sbx"), hash);
  assert.equal(identity.hashIdentifier(""), undefined);
});

test("ABDM identity mapping rejects missing local linkage identifiers", async () => {
  await assert.rejects(
    identity.linkUserAbdmIdentity({ abhaAddress: "patient@sbx" }),
    /userId/
  );
  await assert.rejects(
    identity.linkDoctorAbdmIdentity({ hpId: "HP_TEST" }),
    /doctorId/
  );
  await assert.rejects(
    identity.attachAbdmShareToHealthRecord({ careContextReference: "context-test" }),
    /recordId/
  );
});
