const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const User = require("../models/User");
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

function mockQuery(resolveValue) {
  return {
    session: async () => resolveValue(),
    then(resolve, reject) {
      return Promise.resolve().then(resolveValue).then(resolve, reject);
    },
  };
}

test("doctor application approval and rejection are admin-only and transactional", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originals = {
    startSession: mongoose.startSession,
    findApplications: DoctorApplication.find,
    findApplicationById: DoctorApplication.findById,
    findOneAndUpdateApplication: DoctorApplication.findOneAndUpdate,
    findUserById: User.findById,
    findDoctor: Doctor.findOne,
    createDoctor: Doctor.create,
  };
  const calls = {
    transaction: 0,
    list: 0,
    findApplication: 0,
    findUser: 0,
    findDoctor: 0,
    createDoctor: 0,
    saveApplication: 0,
    saveUser: 0,
    rejectApplication: 0,
  };
  const applications = new Map();
  const users = new Map();
  const doctors = [];
  let transactionFailure = null;

  function addApplication(id, userId) {
    const application = {
      _id: id,
      userId,
      name: "Dr. Applicant",
      specialization: "Cardiology",
      qualifications: "MBBS, MD",
      experience: 8,
      hospital: "City Hospital",
      registrationNumber: `REG-${id}`,
      registrationCouncil: "State Medical Council",
      fee: 700,
      availableDays: ["Monday"],
      availableTime: "10:00 AM - 4:00 PM",
      city: "Pune",
      state: "Maharashtra",
      status: "pending",
      save: async () => {
        calls.saveApplication += 1;
      },
    };
    applications.set(id, application);
    return application;
  }

  function addUser(id, role = "patient") {
    const user = {
      _id: id,
      role,
      save: async () => {
        calls.saveUser += 1;
      },
    };
    users.set(id, user);
    return user;
  }

  process.env.JWT_SECRET = "doctor-application-approval-test-secret";
  addApplication("application-approve", "user-approve");
  addApplication("application-reject", "user-reject");
  addApplication("application-duplicate-profile", "user-duplicate-profile");
  addApplication("application-missing-user", "user-missing");
  addApplication("application-unsupported-transaction", "user-unsupported");
  addUser("user-approve");
  addUser("user-reject");
  addUser("user-duplicate-profile");
  addUser("user-unsupported");
  doctors.push({
    _id: "existing-doctor-profile",
    userId: "user-duplicate-profile",
    applicationId: "old-application",
  });

  mongoose.startSession = async () => ({
    withTransaction: async (callback) => {
      calls.transaction += 1;
      if (transactionFailure) {
        throw transactionFailure;
      }
      return callback();
    },
    endSession: async () => {},
  });
  DoctorApplication.find = (filter) => ({
    sort: async () => {
      calls.list += 1;
      return Array.from(applications.values())
        .filter((application) => application.status === filter.status)
        .sort((left, right) => left._id.localeCompare(right._id));
    },
  });
  DoctorApplication.findById = (id) => {
    calls.findApplication += 1;
    return mockQuery(() => applications.get(id) || null);
  };
  DoctorApplication.findOneAndUpdate = async (filter, update) => {
    calls.rejectApplication += 1;
    const application = applications.get(filter._id);
    if (!application || application.status !== filter.status) {
      return null;
    }
    application.status = update.$set.status;
    return application;
  };
  User.findById = (id) => {
    calls.findUser += 1;
    return mockQuery(() => users.get(id) || null);
  };
  Doctor.findOne = (filter) => {
    calls.findDoctor += 1;
    return mockQuery(() =>
      doctors.find((doctor) =>
        filter.$or.some((condition) =>
          Object.entries(condition).every(
            ([key, value]) => String(doctor[key]) === String(value)
          )
        )
      ) || null
    );
  };
  Doctor.create = async (documents) => {
    calls.createDoctor += 1;
    const doctor = {
      _id: `doctor-${calls.createDoctor}`,
      ...documents[0],
    };
    doctors.push(doctor);
    return [doctor];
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
    mongoose.startSession = originals.startSession;
    DoctorApplication.find = originals.findApplications;
    DoctorApplication.findById = originals.findApplicationById;
    DoctorApplication.findOneAndUpdate =
      originals.findOneAndUpdateApplication;
    User.findById = originals.findUserById;
    Doctor.findOne = originals.findDoctor;
    Doctor.create = originals.createDoctor;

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
  const adminEndpoints = [
    ["GET", "/api/doctor-applications/pending"],
    ["POST", "/api/doctor-applications/application-approve/approve"],
    ["POST", "/api/doctor-applications/application-reject/reject"],
  ];

  for (const [method, path] of adminEndpoints) {
    assert.equal((await request(port, method, path)).status, 401);
    const patientResponse = await request(
      port,
      method,
      path,
      patientToken,
      { status: "approved", role: "admin", userId: "attacker" }
    );
    assert.equal(patientResponse.status, 403, `${method} ${path}`);
  }
  assert.equal(calls.transaction, 0);
  assert.equal(calls.list, 0);
  assert.equal(calls.rejectApplication, 0);

  const pendingResponse = await request(
    port,
    "GET",
    "/api/doctor-applications/pending",
    adminToken
  );
  assert.equal(pendingResponse.status, 200);
  assert.equal(pendingResponse.body.count, 5);
  assert.ok(pendingResponse.body.applications.every(
    (application) => application.status === "pending"
  ));

  const approval = await request(
    port,
    "POST",
    "/api/doctor-applications/application-approve/approve",
    adminToken,
    {
      status: "rejected",
      role: "patient",
      userId: "attacker",
      isVerified: false,
    }
  );
  assert.equal(approval.status, 200);
  assert.equal(approval.body.application.userId, "user-approve");
  assert.equal(approval.body.application.status, "approved");
  assert.equal(approval.body.doctor.userId, "user-approve");
  assert.equal(
    approval.body.doctor.applicationId,
    "application-approve"
  );
  assert.equal(approval.body.doctor.isVerified, true);
  assert.equal(users.get("user-approve").role, "doctor");

  const duplicateApproval = await request(
    port,
    "POST",
    "/api/doctor-applications/application-approve/approve",
    adminToken
  );
  assert.equal(duplicateApproval.status, 409);
  assert.equal(calls.createDoctor, 1);

  const rejection = await request(
    port,
    "POST",
    "/api/doctor-applications/application-reject/reject",
    adminToken,
    { status: "approved", role: "doctor" }
  );
  assert.equal(rejection.status, 200);
  assert.equal(rejection.body.application.status, "rejected");
  assert.equal(users.get("user-reject").role, "patient");
  assert.equal(calls.saveUser, 1);

  const duplicateProfile = await request(
    port,
    "POST",
    "/api/doctor-applications/application-duplicate-profile/approve",
    adminToken
  );
  assert.equal(duplicateProfile.status, 409);
  assert.equal(
    applications.get("application-duplicate-profile").status,
    "pending"
  );
  assert.equal(users.get("user-duplicate-profile").role, "patient");
  assert.equal(calls.createDoctor, 1);

  const missingApplicant = await request(
    port,
    "POST",
    "/api/doctor-applications/application-missing-user/approve",
    adminToken
  );
  assert.equal(missingApplicant.status, 404);
  assert.equal(
    applications.get("application-missing-user").status,
    "pending"
  );

  transactionFailure = {
    code: 20,
    message: "Transaction numbers are only allowed on a replica set member",
  };
  const unsupportedTransaction = await request(
    port,
    "POST",
    "/api/doctor-applications/application-unsupported-transaction/approve",
    adminToken
  );
  assert.equal(unsupportedTransaction.status, 503);
  assert.equal(
    applications.get("application-unsupported-transaction").status,
    "pending"
  );
  assert.equal(users.get("user-unsupported").role, "patient");
  assert.equal(calls.createDoctor, 1);
});
