const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const DoctorApplication = require("../models/DoctorApplication");
const doctorApplicationRoutes = require("../routes/doctorApplicationRoutes");

function request(port, method, path, token, body) {
  return new Promise((resolve, reject) => {
    const bodyText = body === undefined ? null : JSON.stringify(body);
    const headers = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method,
        path,
        headers,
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

    if (bodyText) {
      req.write(bodyText);
    }

    req.end();
  });
}

test("doctor applications accept only patients and force trusted pending ownership", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindOne = DoctorApplication.findOne;
  const originalCreate = DoctorApplication.create;
  const applications = [];
  const calls = { findOne: 0, create: 0 };

  process.env.JWT_SECRET = "doctor-application-routes-test-secret";
  DoctorApplication.findOne = async ({ userId, status }) => {
    calls.findOne += 1;
    return applications.find(
      (application) =>
        application.userId === userId && application.status === status
    ) || null;
  };
  DoctorApplication.create = async (data) => {
    calls.create += 1;
    const application = {
      _id: `application-${calls.create}`,
      ...data,
    };
    applications.push(application);
    return application;
  };

  const app = express();
  app.use(express.json());
  app.use("/api/doctor-applications", doctorApplicationRoutes);
  app.use((req, res) =>
    res.status(404).json({ success: false, message: "Not found" })
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    DoctorApplication.findOne = originalFindOne;
    DoctorApplication.create = originalCreate;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const tokenFor = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET);
  const applicationBody = {
    name: "Dr. Applicant",
    specialization: "Cardiology",
    qualifications: "MBBS, MD",
    experience: 8,
    hospital: "City Hospital",
    registrationNumber: "REG-12345",
    registrationCouncil: "State Medical Council",
    fee: 700,
    availableDays: ["Monday", "Wednesday"],
    availableTime: "10:00 AM - 4:00 PM",
    city: "Pune",
    state: "Maharashtra",
    userId: "another-user",
    role: "admin",
    status: "approved",
  };
  const endpoint = "/api/doctor-applications";

  const unauthenticated = await request(
    port,
    "POST",
    endpoint,
    null,
    applicationBody
  );
  assert.equal(unauthenticated.status, 401);

  for (const role of ["doctor", "admin"]) {
    const response = await request(
      port,
      "POST",
      endpoint,
      tokenFor(`${role}-1`, role),
      applicationBody
    );
    assert.equal(response.status, 403, `${role} must not submit as a patient`);
  }
  assert.deepEqual(calls, { findOne: 0, create: 0 });

  const patientToken = tokenFor("patient-1", "patient");
  const submitted = await request(
    port,
    "POST",
    endpoint,
    patientToken,
    applicationBody
  );
  assert.equal(submitted.status, 201);
  assert.equal(submitted.body.application.userId, "patient-1");
  assert.equal(submitted.body.application.status, "pending");
  assert.equal(submitted.body.application.role, undefined);
  assert.equal(applications[0].userId, "patient-1");
  assert.equal(applications[0].status, "pending");
  assert.equal(calls.create, 1);

  const duplicate = await request(
    port,
    "POST",
    endpoint,
    patientToken,
    applicationBody
  );
  assert.equal(duplicate.status, 409);
  assert.equal(calls.create, 1);

  const statusChange = await request(
    port,
    "PUT",
    `${endpoint}/application-1`,
    patientToken,
    { status: "approved" }
  );
  assert.equal(statusChange.status, 404);
  assert.equal(applications[0].status, "pending");
});
