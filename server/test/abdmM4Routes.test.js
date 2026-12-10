const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const m4 = require("../services/abdmM4Service");
const abdmM4Routes = require("../routes/abdmM4Routes");

function request(port, path, token, body = {}) {
  return new Promise((resolve, reject) => {
    const bodyText = JSON.stringify(body);
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method: "POST",
        path,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(bodyText),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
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
    req.end(bodyText);
  });
}

test("M4 professional document operations require doctor or admin and preserve patient routes", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalM4Request = m4.m4Request;
  const calls = [];
  const professionalRoutes = [
    {
      path: "/api/abdm/m4/professionals/documents-list",
      upstreamPath: "/apis/v1/doctors/fetch-documents-list",
    },
    {
      path: "/api/abdm/m4/professionals/upload-document",
      upstreamPath: "/apis/v1/uploads/upload-document",
    },
    {
      path: "/api/abdm/m4/professionals/info",
      upstreamPath: "/apis/v1/doctors/fetch-professional-info",
    },
  ];

  process.env.JWT_SECRET = "abdm-m4-routes-test-secret";
  m4.m4Request = async (method, path) => {
    calls.push({ method, path });
    return {
      status: 200,
      ok: true,
      body: { success: true },
    };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/abdm/m4", abdmM4Routes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    m4.m4Request = originalM4Request;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const tokenFor = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET);
  const patientToken = tokenFor("patient-1", "patient");

  for (const route of professionalRoutes) {
    const unauthenticated = await request(port, route.path);
    assert.equal(unauthenticated.status, 401, route.path);
    assert.equal(
      unauthenticated.body.message,
      "Access denied. No token provided.",
      "authentication should run before the role check"
    );

    const patient = await request(port, route.path, patientToken);
    assert.equal(patient.status, 403, route.path);
  }
  assert.equal(calls.length, 0);

  for (const role of ["doctor", "admin"]) {
    const token = tokenFor(`${role}-1`, role);
    for (const route of professionalRoutes) {
      const response = await request(port, route.path, token);
      assert.equal(response.status, 200, `${role} ${route.path}`);
      assert.equal(response.body.ok, true);
    }
  }

  const patientIdentityResponse = await request(
    port,
    "/api/abdm/m4/aadhaar/generate-link",
    patientToken
  );
  assert.equal(patientIdentityResponse.status, 200);

  assert.deepEqual(
    calls.map(({ method, path }) => ({ method, path })),
    [
      ...professionalRoutes.map(({ upstreamPath }) => ({
        method: "POST",
        path: upstreamPath,
      })),
      ...professionalRoutes.map(({ upstreamPath }) => ({
        method: "POST",
        path: upstreamPath,
      })),
      { method: "POST", path: "/aadhaar/generateLink" },
    ]
  );
});
