const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const doctorRoutes = require("../routes/doctorRoutes");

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

test("doctor routes enforce admin CRUD and doctor self-profile ownership", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalCreate = Doctor.create;
  const originalFind = Doctor.find;
  const originalFindOne = Doctor.findOne;
  const originalFindById = Doctor.findById;
  const originalFindByIdAndUpdate = Doctor.findByIdAndUpdate;
  const originalApplicationDistinct = DoctorApplication.distinct;
  const calls = {
    create: 0,
    find: 0,
    findOne: 0,
    findById: 0,
    update: 0,
    delete: 0,
  };
  const profiles = {
    "doctor-1": {
      _id: "doctor-1",
      userId: "doctor-1",
      name: "Test Doctor",
      isVerified: true,
    },
    "doctor-2": {
      _id: "doctor-2",
      userId: "doctor-2",
      name: "Another Doctor",
      isVerified: true,
    },
  };
  const updates = [];

  process.env.JWT_SECRET = "doctor-routes-test-secret";
  Doctor.create = async (data) => {
    calls.create += 1;
    return { _id: "doctor-1", ...data };
  };
  Doctor.find = async () => {
    calls.find += 1;
    return [{ _id: "doctor-1", name: "Test Doctor", isVerified: true }];
  };
  Doctor.findOne = async (filter) => {
    calls.findOne += 1;
    return filter.userId === "doctor-1" ? profiles["doctor-1"] : null;
  };
  Doctor.findById = async (id) => {
    calls.findById += 1;
    const profile = profiles[id];
    if (!profile) {
      return null;
    }
    return {
      ...profile,
      deleteOne: async () => {
        calls.delete += 1;
      },
    };
  };
  DoctorApplication.distinct = async () => [];
  Doctor.findByIdAndUpdate = async (id, data) => {
    calls.update += 1;
    updates.push({ id, data });
    return { ...profiles[id], ...data };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/doctors", doctorRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    Doctor.create = originalCreate;
    Doctor.find = originalFind;
    Doctor.findOne = originalFindOne;
    Doctor.findById = originalFindById;
    Doctor.findByIdAndUpdate = originalFindByIdAndUpdate;
    DoctorApplication.distinct = originalApplicationDistinct;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const patientToken = jwt.sign(
    { id: "patient-1", role: "patient" },
    process.env.JWT_SECRET
  );
  const adminToken = jwt.sign(
    { id: "admin-1", role: "admin" },
    process.env.JWT_SECRET
  );
  const doctorToken = jwt.sign(
    { id: "doctor-1", role: "doctor" },
    process.env.JWT_SECRET
  );
  const createBody = {
    name: "Test Doctor",
    hospital: "Test Hospital",
    specialization: "General",
  };

  for (const [method, path, body] of [
    ["POST", "/api/doctors/add", createBody],
    ["PUT", "/api/doctors/doctor-1", { name: "Updated Doctor" }],
    ["DELETE", "/api/doctors/doctor-1"],
  ]) {
    const unauthenticated = await request(port, method, path, null, body);
    assert.equal(unauthenticated.status, 401, `${method} ${path}`);

    const patient = await request(port, method, path, patientToken, body);
    assert.equal(patient.status, 403, `${method} ${path}`);
  }

  assert.deepEqual(calls, {
    create: 0,
    find: 0,
    findOne: 0,
    findById: 0,
    update: 0,
    delete: 0,
  });

  assert.equal(
    (await request(port, "POST", "/api/doctors/add", adminToken, createBody))
      .status,
    201
  );
  assert.equal(
    (
      await request(port, "PUT", "/api/doctors/doctor-1", adminToken, {
        name: "Updated Doctor",
      })
    ).status,
    200
  );
  assert.equal(
    (await request(port, "DELETE", "/api/doctors/doctor-1", adminToken)).status,
    200
  );
  assert.equal(calls.create, 1);
  assert.equal(calls.update, 1);
  assert.equal(calls.delete, 1);

  const ownProfile = await request(
    port,
    "GET",
    "/api/doctors/me",
    doctorToken
  );
  assert.equal(ownProfile.status, 200);
  assert.equal(ownProfile.body.doctor._id, "doctor-1");

  const unauthenticatedOwnProfile = await request(
    port,
    "GET",
    "/api/doctors/me",
    null
  );
  assert.equal(unauthenticatedOwnProfile.status, 401);
  assert.equal(
    (await request(port, "GET", "/api/doctors/me", patientToken)).status,
    403
  );

  const ownManagementProfile = await request(
    port,
    "GET",
    "/api/doctors/manage/doctor-1",
    doctorToken
  );
  assert.equal(ownManagementProfile.status, 200);

  const crossUserManagementProfile = await request(
    port,
    "GET",
    "/api/doctors/manage/doctor-2",
    doctorToken
  );
  assert.equal(crossUserManagementProfile.status, 403);

  const ownUpdate = await request(
    port,
    "PUT",
    "/api/doctors/doctor-1",
    doctorToken,
    {
      hospital: "Updated Hospital",
      qualifications: "MBBS",
      userId: "doctor-2",
      applicationId: "application-2",
      isVerified: false,
      status: "Unavailable",
      availableDays: ["Monday"],
    }
  );
  assert.equal(ownUpdate.status, 200);
  assert.deepEqual(updates[1], {
    id: "doctor-1",
    data: {
      hospital: "Updated Hospital",
      qualifications: "MBBS",
    },
  });

  const updateCountBeforeCrossUserRequest = calls.update;
  const crossUserUpdate = await request(
    port,
    "PUT",
    "/api/doctors/doctor-2",
    doctorToken,
    { hospital: "Unauthorized Hospital" }
  );
  assert.equal(crossUserUpdate.status, 403);
  assert.equal(calls.update, updateCountBeforeCrossUserRequest);

  const adminManagementProfile = await request(
    port,
    "GET",
    "/api/doctors/manage/doctor-2",
    adminToken
  );
  assert.equal(adminManagementProfile.status, 200);

  const doctorVerificationAttempt = await request(
    port,
    "PATCH",
    "/api/doctors/admin/doctor-2/verification",
    doctorToken,
    { isVerified: false }
  );
  assert.equal(doctorVerificationAttempt.status, 403);

  const adminUpdateCount = calls.update;
  const adminImmutableFieldsUpdate = await request(
    port,
    "PUT",
    "/api/doctors/doctor-2",
    adminToken,
    {
      name: "Admin Edited Name",
      userId: "doctor-1",
      applicationId: "application-1",
      isVerified: false,
    }
  );
  assert.equal(adminImmutableFieldsUpdate.status, 200);
  assert.equal(calls.update, adminUpdateCount + 1);
  assert.deepEqual(updates[updates.length - 1], {
    id: "doctor-2",
    data: { name: "Admin Edited Name" },
  });

  assert.equal((await request(port, "GET", "/api/doctors")).status, 200);
  assert.equal(
    (await request(port, "GET", "/api/doctors/doctor-1")).status,
    200
  );
  assert.equal(calls.find, 1);
  assert.equal(calls.findOne, 1);
  assert.equal(calls.findById, 9);
});
