const test = require("node:test");
const assert = require("node:assert/strict");
const recordShare = require("../services/abdmRecordShareService");

test("record-share PHR auth requires an ABDM PHR token", () => {
  assert.throws(
    () => recordShare.requirePhrAuthToken({ headers: {} }),
    /X-AUTH-TOKEN/
  );
  assert.equal(
    recordShare.requirePhrAuthToken({ headers: { "x-auth-token": "Bearer token-value" } }),
    "Bearer token-value"
  );
});

test("record-share share rejects without sandbox gateway credentials", async () => {
  const previous = {
    environment: process.env.ABDM_ENV,
    clientId: process.env.ABDM_CLIENT_ID,
    clientSecret: process.env.ABDM_CLIENT_SECRET,
  };
  process.env.ABDM_ENV = "sandbox";
  process.env.ABDM_CLIENT_ID = "";
  process.env.ABDM_CLIENT_SECRET = "";

  await assert.rejects(
    recordShare.sharePatientRecords({
      hiuId: "TEST_HIU",
      phrToken: "TEST_PHR_TOKEN",
      body: { transactionId: "test-transaction", consent: { permission: { accessMode: "VIEW" } } },
    }),
    /credentials are not configured/
  );

  if (previous.environment === undefined) delete process.env.ABDM_ENV;
  else process.env.ABDM_ENV = previous.environment;
  if (previous.clientId === undefined) delete process.env.ABDM_CLIENT_ID;
  else process.env.ABDM_CLIENT_ID = previous.clientId;
  if (previous.clientSecret === undefined) delete process.env.ABDM_CLIENT_SECRET;
  else process.env.ABDM_CLIENT_SECRET = previous.clientSecret;
});

test("record-share outbound operations require HIU ID", async () => {
  await assert.rejects(
    recordShare.replyToShare({ hiuId: "", body: {} }),
    /X-HIU-ID/
  );
  await assert.rejects(
    recordShare.notifyTransfer({ hiuId: "", body: {} }),
    /X-HIU-ID/
  );
});
