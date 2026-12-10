const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const recordShare = require("../services/abdmRecordShareService");
const router = require("../routes/abdmRecordShareRoutes");

function request(port, token) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method: "POST",
        path: "/api/abdm/record-share/on-share",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: body ? JSON.parse(body) : null,
          });
        });
      }
    );

    req.on("error", reject);
    req.end(JSON.stringify({ requestId: "test-request" }));
  });
}

test("record-share routes authenticate before role checks and allow configured roles", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalReplyToShare = recordShare.replyToShare;
  let handlerCalls = 0;

  process.env.JWT_SECRET = "record-share-route-test-secret";
  recordShare.replyToShare = async () => {
    handlerCalls += 1;
    return { success: true };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/abdm/record-share", router);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    recordShare.replyToShare = originalReplyToShare;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const expiredToken = jwt.sign(
    { id: "expired-user", role: "patient", exp: Math.floor(Date.now() / 1000) - 1 },
    process.env.JWT_SECRET
  );

  assert.equal((await request(port)).status, 401);
  assert.equal((await request(port, "invalid-token")).status, 401);
  assert.equal((await request(port, expiredToken)).status, 401);

  const unauthorizedToken = jwt.sign(
    { id: "unauthorized-user", role: "nurse" },
    process.env.JWT_SECRET
  );
  assert.equal((await request(port, unauthorizedToken)).status, 403);
  assert.equal(handlerCalls, 0);

  for (const role of ["patient", "doctor", "asha", "admin"]) {
    const token = jwt.sign(
      { id: `${role}-user`, role },
      process.env.JWT_SECRET
    );
    const response = await request(port, token);

    assert.equal(response.status, 202, `${role} should be authorized`);
    assert.equal(response.body.success, true);
  }

  assert.equal(handlerCalls, 4);
});
