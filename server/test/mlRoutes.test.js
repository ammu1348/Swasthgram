const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");

const mlRoutes = require("../routes/mlRoutes");
const mlService = require("../services/mlService");

function request(port, method, path, token, body) {
  return new Promise((resolve, reject) => {
    const bodyText = body === undefined ? null : JSON.stringify(body);
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }
    const req = http.request(
      { hostname: "127.0.0.1", port, method, path, headers },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          responseBody += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            body: responseBody ? JSON.parse(responseBody) : null,
          });
        });
      }
    );
    req.on("error", reject);
    if (bodyText) req.write(bodyText);
    req.end();
  });
}

test("ML proxy requires auth, validates input, forwards predictions, 503 when unconfigured", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const previousUrl = process.env.ML_SERVICE_URL;
  process.env.JWT_SECRET = "test-secret-for-ml-routes";
  delete process.env.ML_SERVICE_URL;

  const app = express();
  app.use(express.json());
  app.use("/api/ml", mlRoutes);
  const server = app.listen(0);
  await once(server, "listening");
  const port = server.address().port;
  const token = jwt.sign(
    { id: "507f1f77bcf86cd799439011", role: "patient" },
    process.env.JWT_SECRET
  );

  t.after(async () => {
    mlService.__setFetchForTests(null);
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    if (previousUrl === undefined) delete process.env.ML_SERVICE_URL;
    else process.env.ML_SERVICE_URL = previousUrl;
    await new Promise((resolve) => server.close(resolve));
  });

  // No token -> 401
  let res = await request(port, "GET", "/api/ml/symptoms", null);
  assert.equal(res.status, 401);

  // Unconfigured (no ML_SERVICE_URL, no mock) -> 503
  mlService.__setFetchForTests(null);
  res = await request(port, "GET", "/api/ml/symptoms", token);
  assert.equal(res.status, 503);
  assert.match(res.body.message, /not configured/i);

  // Validation happens before forwarding
  res = await request(port, "POST", "/api/ml/predict/symptoms", token, {
    symptoms: [],
  });
  assert.equal(res.status, 400);

  res = await request(port, "POST", "/api/ml/predict/diabetes-risk", token, {
    glucose: 120,
  });
  assert.equal(res.status, 400);

  // Mocked ML service: forwarding + field mapping
  const calls = [];
  mlService.__setFetchForTests(async (url, options) => {
    calls.push({ url, options });
    const payload = url.endsWith("/predict/symptoms")
      ? {
          predictions: [
            {
              condition: "Fungal infection",
              probability: 0.9,
              specialization: "Dermatologist",
              urgency: "routine",
            },
          ],
          disclaimer: "not a medical diagnosis",
        }
      : url.endsWith("/symptoms")
        ? { symptoms: ["itching", "cough"], count: 2 }
        : {
            risk_probability: 0.42,
            risk_level: "moderate",
            disclaimer: "not a medical diagnosis",
          };
    return { ok: true, status: 200, json: async () => payload };
  });

  res = await request(port, "GET", "/api/ml/symptoms", token);
  assert.equal(res.status, 200);
  assert.equal(res.body.count, 2);

  res = await request(port, "POST", "/api/ml/predict/symptoms", token, {
    symptoms: ["itching"],
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.predictions[0].condition, "Fungal infection");

  res = await request(port, "POST", "/api/ml/predict/diabetes-risk", token, {
    pregnancies: 1,
    glucose: 140,
    bloodPressure: 80,
    bmi: 30,
    age: 40,
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.risk_level, "moderate");
  const forwarded = JSON.parse(calls[calls.length - 1].options.body);
  assert.equal(forwarded.blood_pressure, 80);
  assert.equal(forwarded.glucose, 140);
});
