const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const { applySecurity } = require("../middleware/security");

function request(port, method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: "127.0.0.1", port, method, path, headers },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          responseBody += chunk;
        });
        res.on("end", () => {
          let body = null;
          try {
            body = responseBody ? JSON.parse(responseBody) : null;
          } catch {
            body = responseBody;
          }
          resolve({ status: res.statusCode, headers: res.headers, body });
        });
      }
    );
    req.on("error", reject);
    req.end();
  });
}

async function startApp(t, options) {
  const app = express();
  // Tests opt out of the NODE_ENV=test limiter skip so limits can be
  // exercised with small thresholds; production defaults stay untouched.
  applySecurity(app, { skipRateLimit: () => false, ...options });
  app.use(express.json({ limit: "1mb" }));
  app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
  app.post("/api/auth/login", (req, res) =>
    res.status(200).json({ success: true })
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );
  return server.address().port;
}

test("security middleware sets Helmet headers and hides Express", async (t) => {
  const port = await startApp(t, { globalLimit: 100, authLimit: 100 });

  const response = await request(port, "GET", "/health");

  assert.equal(response.status, 200);
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-frame-options"], "SAMEORIGIN");
  assert.ok(response.headers["content-security-policy"]);
  assert.ok(response.headers["strict-transport-security"]);
  assert.equal(response.headers["x-powered-by"], undefined);
});

test("auth rate limiter returns 429 JSON after the threshold", async (t) => {
  const port = await startApp(t, { globalLimit: 100, authLimit: 3 });

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await request(port, "POST", "/api/auth/login");
    assert.equal(response.status, 200, `attempt ${attempt}`);
  }

  const blocked = await request(port, "POST", "/api/auth/login");
  assert.equal(blocked.status, 429);
  assert.deepEqual(blocked.body, {
    success: false,
    message: "Too many requests, please try again later.",
  });
  // Modern RateLimit headers on, legacy X-RateLimit headers off.
  assert.ok(
    blocked.headers["ratelimit"] || blocked.headers["ratelimit-limit"]
  );
  assert.equal(blocked.headers["x-ratelimit-limit"], undefined);
});

test("CORS allows the frontend origin, rejects others, allows no-origin", async (t) => {
  const port = await startApp(t, { globalLimit: 100, authLimit: 100 });

  const allowed = await request(port, "GET", "/health", {
    Origin: "https://swasthgram.vercel.app",
  });
  assert.equal(allowed.status, 200);
  assert.equal(
    allowed.headers["access-control-allow-origin"],
    "https://swasthgram.vercel.app"
  );

  const rejected = await request(port, "GET", "/health", {
    Origin: "https://evil.example.com",
  });
  assert.equal(rejected.headers["access-control-allow-origin"], undefined);

  // curl / health checks / ABDM server-to-server callbacks send no Origin.
  const noOrigin = await request(port, "GET", "/health");
  assert.equal(noOrigin.status, 200);
  assert.deepEqual(noOrigin.body, { status: "ok" });
});
