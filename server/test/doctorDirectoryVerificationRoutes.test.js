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

test("doctor directory exposes only verified profiles and isolates admin review routes", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalDoctorFind = Doctor.find;
  const originalDoctorFindById = Doctor.findById;
  const originalDoctorFindByIdAndUpdate = Doctor.findByIdAndUpdate;
  const originalApplicationDistinct = DoctorApplication.distinct;
  const originalApplicationFindById = DoctorApplication.findById;
  const approvedApplicationIds = ["approved-application"];
  const applications = new Map([
    ["approved-application", { _id: "approved-application", status: "approved" }],
    ["pending-application", { _id: "pending-application", status: "pending" }],
  ]);
  const doctors = new Map([
    [
      "verified-legacy",
      {
        _id: "verified-legacy",
        name: "Verified Legacy Doctor",
        specialization: "Cardiology",
        hospital: "City Hospital",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: true,
      },
    ],
    [
      "verified-approved",
      {
        _id: "verified-approved",
        name: "Verified Approved Doctor",
        specialization: "Cardiology",
        hospital: "City Hospital",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: true,
        applicationId: "approved-application",
      },
    ],
    [
      "verified-pending",
      {
        _id: "verified-pending",
        name: "Verified Pending Doctor",
        specialization: "Cardiology",
        hospital: "City Hospital",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: true,
        applicationId: "pending-application",
      },
    ],
    [
      "legacy-unverified",
      {
        _id: "legacy-unverified",
        name: "Legacy Unverified Doctor",
        specialization: "Cardiology",
        hospital: "City Hospital",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
      },
    ],
  ]);
  const findFilters = [];
  let verificationUpdates = 0;

  function matchesDoctor(doctor, filter) {
    if (filter.status && doctor.status !== filter.status) {
      return false;
    }
    if (filter.isVerified === true && doctor.isVerified !== true) {
      return false;
    }
    if (
      filter.isVerified?.$ne !== undefined &&
      doctor.isVerified === filter.isVerified.$ne
    ) {
      return false;
    }
    if (
      filter.$or &&
      !filter.$or.some((condition) => {
        const applicationCondition = condition.applicationId;
        if (applicationCondition === null) {
          return !doctor.applicationId;
        }
        return applicationCondition?.$in?.some(
          (id) => id === doctor.applicationId
        );
      })
    ) {
      return false;
    }
    for (const field of ["name", "hospital", "city", "specialization"]) {
      if (filter[field]?.$regex) {
        const regex = new RegExp(filter[field].$regex, filter[field].$options);
        if (!regex.test(doctor[field])) {
          return false;
        }
      } else if (filter[field] && doctor[field] !== filter[field]) {
        return false;
      }
    }
    return true;
  }

  process.env.JWT_SECRET = "doctor-directory-verification-test-secret";
  DoctorApplication.distinct = async (field, filter) => {
    assert.equal(field, "_id");
    assert.deepEqual(filter, { status: "approved" });
    return approvedApplicationIds;
  };
  DoctorApplication.findById = async (id) => applications.get(id) || null;
  Doctor.find = async (filter) => {
    findFilters.push(filter);
    return Array.from(doctors.values()).filter((doctor) =>
      matchesDoctor(doctor, filter)
    );
  };
  Doctor.findById = async (id) => doctors.get(id) || null;
  Doctor.findByIdAndUpdate = async (id, updates) => {
    verificationUpdates += 1;
    const doctor = doctors.get(id);
    if (!doctor) {
      return null;
    }
    Object.assign(doctor, updates);
    return doctor;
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
    Doctor.find = originalDoctorFind;
    Doctor.findById = originalDoctorFindById;
    Doctor.findByIdAndUpdate = originalDoctorFindByIdAndUpdate;
    DoctorApplication.distinct = originalApplicationDistinct;
    DoctorApplication.findById = originalApplicationFindById;

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const tokenFor = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET);
  const patientToken = tokenFor("patient-1", "patient");
  const adminToken = tokenFor("admin-1", "admin");
  const listingPath =
    "/api/doctors?search=Verified&hospital=City%20Hospital&city=Pune&specialization=Cardiology";

  for (const token of [null, patientToken]) {
    const listing = await request(port, "GET", listingPath, token);
    assert.equal(listing.status, 200);
    assert.deepEqual(
      listing.body.doctors.map((doctor) => doctor._id).sort(),
      ["verified-approved", "verified-legacy"]
    );
  }
  assert.equal(findFilters[0].status, "Available");
  assert.equal(findFilters[0].isVerified, true);
  assert.deepEqual(findFilters[0].hospital, {
    $regex: "City Hospital",
    $options: "i",
  });
  assert.deepEqual(findFilters[0].city, { $regex: "Pune", $options: "i" });
  assert.deepEqual(findFilters[0].specialization, {
    $regex: "Cardiology",
    $options: "i",
  });

  // Partial filters match, and regex characters in user input are
  // escaped: "Verified." must not match "Verified Legacy Doctor".
  const partial = await request(port, "GET", "/api/doctors?city=pun");
  assert.equal(partial.status, 200);
  assert.deepEqual(
    partial.body.doctors.map((doctor) => doctor._id).sort(),
    ["verified-approved", "verified-legacy"]
  );
  const escaped = await request(
    port,
    "GET",
    "/api/doctors?search=Verified."
  );
  assert.equal(escaped.status, 200);
  assert.deepEqual(escaped.body.doctors, []);
  assert.deepEqual(findFilters[3].name, {
    $regex: "Verified\\.",
    $options: "i",
  });
  assert.deepEqual(findFilters[0].name, {
    $regex: "Verified",
    $options: "i",
  });

  assert.equal(
    (await request(port, "GET", "/api/doctors/verified-legacy")).status,
    200
  );
  assert.equal(
    (await request(port, "GET", "/api/doctors/verified-approved")).status,
    200
  );
  assert.equal(
    (await request(port, "GET", "/api/doctors/verified-pending")).status,
    404
  );
  assert.equal(
    (await request(port, "GET", "/api/doctors/legacy-unverified")).status,
    404
  );

  for (const token of [null, patientToken]) {
    const response = await request(
      port,
      "GET",
      "/api/doctors/admin/unverified",
      token
    );
    assert.equal(response.status, token ? 403 : 401);
  }

  const unverifiedList = await request(
    port,
    "GET",
    "/api/doctors/admin/unverified",
    adminToken
  );
  assert.equal(unverifiedList.status, 200);
  assert.deepEqual(
    unverifiedList.body.doctors.map((doctor) => doctor._id),
    ["legacy-unverified"]
  );
  assert.equal(findFilters[4].isVerified.$ne, true);

  assert.equal(
    (
      await request(
        port,
        "GET",
        "/api/doctors/admin/legacy-unverified",
        patientToken
      )
    ).status,
    403
  );
  const adminProfile = await request(
    port,
    "GET",
    "/api/doctors/admin/legacy-unverified",
    adminToken
  );
  assert.equal(adminProfile.status, 200);
  assert.equal(adminProfile.body.doctor.isVerified, undefined);

  const verifyUnverified = await request(
    port,
    "PATCH",
    "/api/doctors/admin/legacy-unverified/verification",
    adminToken,
    { isVerified: true }
  );
  assert.equal(verifyUnverified.status, 200);
  assert.equal(verifyUnverified.body.doctor.isVerified, true);
  assert.equal(verificationUpdates, 1);
  assert.equal(
    (await request(port, "GET", "/api/doctors/legacy-unverified")).status,
    200
  );

  const verifyPendingApplication = await request(
    port,
    "PATCH",
    "/api/doctors/admin/verified-pending/verification",
    adminToken,
    { isVerified: true }
  );
  assert.equal(verifyPendingApplication.status, 409);
  assert.equal(verificationUpdates, 1);
});
