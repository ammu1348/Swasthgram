const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const Telemedicine = require("../models/Telemedicine");
const telemedicineRoutes = require("../routes/telemedicineRoutes");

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

test("telemedicine routes restrict mutations to admins and preserve authenticated reads", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalCreate = Telemedicine.create;
  const originalFind = Telemedicine.find;
  const originalFindById = Telemedicine.findById;
  const originalFindByIdAndUpdate = Telemedicine.findByIdAndUpdate;
  const calls = {
    create: 0,
    find: 0,
    findById: 0,
    update: 0,
    delete: 0,
  };
  const meeting = {
    _id: "meeting-owned-by-another-admin",
    createdBy: "another-admin",
    doctorName: "Dr. Test",
    doctorSpecialization: "Cardiology",
    patientName: "Test Patient",
    meetingLink: "https://example.test/meeting",
    meetingDate: "2026-12-10T00:00:00.000Z",
    meetingTime: "10:00",
    status: "Scheduled",
  };

  process.env.JWT_SECRET = "telemedicine-routes-test-secret";
  Telemedicine.create = async (data) => {
    calls.create += 1;
    calls.createdMeeting = data;
    return { _id: "new-meeting", ...data };
  };
  Telemedicine.find = () => {
    calls.find += 1;
    return {
      sort: async () => [meeting],
    };
  };
  Telemedicine.findById = async (id) => {
    calls.findById += 1;
    return {
      ...meeting,
      _id: id,
      deleteOne: async () => {
        calls.delete += 1;
      },
    };
  };
  Telemedicine.findByIdAndUpdate = async (id, data) => {
    calls.update += 1;
    return { ...meeting, _id: id, ...data };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/telemedicine", telemedicineRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    Telemedicine.create = originalCreate;
    Telemedicine.find = originalFind;
    Telemedicine.findById = originalFindById;
    Telemedicine.findByIdAndUpdate = originalFindByIdAndUpdate;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const tokenFor = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET);
  const adminToken = tokenFor("admin-1", "admin");
  const patientToken = tokenFor("patient-1", "patient");
  const meetingId = "meeting-owned-by-another-admin";
  const createBody = {
    doctorName: "Dr. Test",
    doctorSpecialization: "Cardiology",
    patientName: "Test Patient",
    meetingLink: "https://example.test/meeting",
    meetingDate: "2026-12-10",
    meetingTime: "10:00",
    status: "Scheduled",
    createdBy: "client-supplied-user",
  };
  const mutations = [
    ["POST", "/api/telemedicine/add", createBody],
    ["PUT", `/api/telemedicine/${meetingId}`, { status: "Completed" }],
    ["DELETE", `/api/telemedicine/${meetingId}`],
  ];

  for (const [method, path, body] of mutations) {
    const unauthenticated = await request(port, method, path, null, body);
    assert.equal(unauthenticated.status, 401, `${method} ${path}`);

    for (const role of ["patient", "doctor", "asha"]) {
      const response = await request(
        port,
        method,
        path,
        tokenFor(`${role}-1`, role),
        body
      );
      assert.equal(response.status, 403, `${role} ${method} ${path}`);
    }
  }

  assert.deepEqual(calls, {
    create: 0,
    find: 0,
    findById: 0,
    update: 0,
    delete: 0,
  });

  assert.equal(
    (
      await request(
        port,
        "POST",
        "/api/telemedicine/add",
        adminToken,
        createBody
      )
    ).status,
    201
  );
  assert.equal(calls.createdMeeting.createdBy, "admin-1");
  assert.equal(
    (
      await request(
        port,
        "PUT",
        `/api/telemedicine/${meetingId}`,
        adminToken,
        { status: "Completed" }
      )
    ).status,
    200
  );
  assert.equal(
    (
      await request(
        port,
        "DELETE",
        `/api/telemedicine/${meetingId}`,
        adminToken
      )
    ).status,
    200
  );

  assert.equal((await request(port, "GET", "/api/telemedicine")).status, 401);
  assert.equal(
    (await request(port, "GET", `/api/telemedicine/${meetingId}`)).status,
    401
  );
  const patientList = await request(
    port,
    "GET",
    "/api/telemedicine",
    patientToken
  );
  assert.equal(patientList.status, 200);
  assert.equal(patientList.body.count, 1);
  const patientMeeting = await request(
    port,
    "GET",
    `/api/telemedicine/${meetingId}`,
    patientToken
  );
  assert.equal(patientMeeting.status, 200);
  assert.equal(patientMeeting.body.meeting.createdBy, "another-admin");

  assert.equal(calls.create, 1);
  assert.equal(calls.find, 1);
  assert.equal(calls.findById, 3);
  assert.equal(calls.update, 1);
  assert.equal(calls.delete, 1);
});
