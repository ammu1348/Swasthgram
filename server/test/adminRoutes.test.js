const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const AdminAudit = require("../models/AdminAudit");
const AbdmAudit = require("../models/AbdmAudit");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const AbdmScanPay = require("../models/AbdmScanPay");
const AbdmScanRegister = require("../models/AbdmScanRegister");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const Emergency = require("../models/Emergency");
const HealthRecord = require("../models/HealthRecord");
const Medicine = require("../models/Medicine");
const MedicineCatalog = require("../models/MedicineCatalog");
const Telemedicine = require("../models/Telemedicine");
const User = require("../models/User");
const adminRoutes = require("../routes/adminRoutes");

function request(port, method, route, token, body) {
  return new Promise((resolve, reject) => {
    const bodyText = body === undefined ? null : JSON.stringify(body);
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (bodyText) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(bodyText);
    }

    const req = http.request(
      { hostname: "127.0.0.1", port, method, path: route, headers },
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

function tokenFor(id, role) {
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET);
}

async function waitForAudit() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const audit = await AdminAudit.findOne({ action: "post medicines" });
    if (audit) return audit;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return null;
}

test(
  "admin API enforces current admin identity, paginates safe data, and audits changes",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "admin-routes-test-secret";
    const mongoServer = await MongoMemoryServer.create();
    let server;

    t.after(async () => {
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      await mongoServer.stop();
      if (previousSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousSecret;
      }
    });

    await mongoose.connect(mongoServer.getUri(), {
      dbName: "swasthgram_admin_test",
    });
    await Promise.all([
      AdminAudit.init(),
      AbdmAudit.init(),
      AbdmRecordShare.init(),
      AbdmScanPay.init(),
      AbdmScanRegister.init(),
      Appointment.init(),
      Doctor.init(),
      DoctorApplication.init(),
      Emergency.init(),
      HealthRecord.init(),
      Medicine.init(),
      MedicineCatalog.init(),
      Telemedicine.init(),
      User.init(),
    ]);

    const [admin, patient, otherPatient, doctorUser, nonAdmin] =
      await User.create([
        {
          name: "Panel Administrator",
          email: "panel-admin@example.test",
          role: "admin",
          password: "must-not-leak-admin-password",
        },
        {
          name: "Panel Patient",
          email: "panel-patient@example.test",
          role: "patient",
          password: "must-not-leak-patient-password",
          firebaseUid: "private-firebase-id",
        },
        {
          name: "Second Panel Patient",
          email: "panel-patient-two@example.test",
          role: "patient",
        },
        {
          name: "Panel Doctor",
          email: "panel-doctor@example.test",
          role: "doctor",
          password: "must-not-leak-doctor-password",
        },
        {
          name: "Not an administrator",
          email: "panel-not-admin@example.test",
          role: "patient",
        },
      ]);
    const doctor = await Doctor.create({
      userId: doctorUser._id,
      name: "Panel Doctor",
      hospital: "Swasthgram Hospital",
      specialization: "General",
      qualifications: "MBBS",
      registrationNumber: "PANEL-DOC-1",
      registrationCouncil: "Medical Council",
      experience: 5,
      fee: 500,
      availableTime: "09:00-17:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
      abdm: { hiuId: "private-doctor-hiu-id" },
    });
    await DoctorApplication.create({
      userId: otherPatient._id,
      name: "Pending Applicant",
      specialization: "Cardiology",
      qualifications: "MD",
      experience: 4,
      hospital: "Panel Clinic",
      registrationNumber: "PANEL-PENDING-1",
      registrationCouncil: "Medical Council",
      fee: 750,
      city: "Pune",
      state: "Maharashtra",
      status: "pending",
    });
    await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: doctor.hospital,
      date: "2026-12-10",
      time: "09:00",
      status: "Confirmed",
    });
    await HealthRecord.create({
      patient: patient._id,
      bloodPressure: "120/80",
      sugarLevel: "95",
      weight: 65,
      temperature: 36.5,
      diagnosis: "PRIVATE_HEALTH_RECORD_SHOULD_NOT_APPEAR",
      prescription: "PRIVATE_PRESCRIPTION_SHOULD_NOT_APPEAR",
    });
    await Medicine.create({
      patient: patient._id,
      prescribedBy: doctor._id,
      authorizationMethod: "appointment",
      appointment: (await Appointment.findOne({ patient: patient._id }))._id,
      medicineName: "PRIVATE_MEDICINE_SHOULD_NOT_APPEAR",
      dosage: "1 tablet",
      frequency: "Daily",
      duration: "5 days",
      startDate: "2026-12-10",
      endDate: "2026-12-14",
    });
    await Emergency.create({
      serviceName: "Panel Ambulance",
      phoneNumber: "112",
      city: "Pune",
      type: "Ambulance",
    });
    await Telemedicine.create({
      doctorName: doctor.name,
      doctorSpecialization: doctor.specialization,
      patientName: patient.name,
      meetingLink: "https://private.example.test/meeting",
      meetingDate: new Date("2026-12-11T00:00:00.000Z"),
      meetingTime: "10:00",
      createdBy: admin._id,
    });

    const app = express();
    app.use(express.json());
    app.use("/api/admin", adminRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    const adminToken = tokenFor(admin._id, "admin");
    const patientToken = tokenFor(patient._id, "patient");
    const forgedAdminToken = tokenFor(nonAdmin._id, "admin");

    const protectedPaths = [
      "/api/admin/overview",
      "/api/admin/patients",
      "/api/admin/doctors",
      "/api/admin/applications",
      "/api/admin/appointments",
      "/api/admin/emergencies",
      "/api/admin/telemedicine",
      "/api/admin/medicines",
      "/api/admin/abdm/status",
      "/api/admin/activity",
    ];
    for (const route of protectedPaths) {
      assert.equal((await request(port, "GET", route)).status, 401, route);
      assert.equal(
        (await request(port, "GET", route, patientToken)).status,
        403,
        route
      );
      assert.equal(
        (await request(port, "GET", route, forgedAdminToken)).status,
        403,
        route
      );
    }
    assert.equal(
      (
        await request(
          port,
          "POST",
          "/api/admin/medicines",
          patientToken,
          { name: "Unauthorized medicine" }
        )
      ).status,
      403
    );
    const protectedMutations = [
      ["POST", "/api/admin/applications/507f1f77bcf86cd799439011/approve", {}],
      [
        "PATCH",
        "/api/admin/doctors/507f1f77bcf86cd799439011/verification",
        { isVerified: true },
      ],
      ["POST", "/api/admin/appointments/507f1f77bcf86cd799439011/cancel", {}],
      ["POST", "/api/admin/emergencies", { serviceName: "Unauthorized" }],
      ["POST", "/api/admin/telemedicine", { doctorName: "Unauthorized" }],
      ["DELETE", "/api/admin/medicines/507f1f77bcf86cd799439011"],
    ];
    for (const [method, route, body] of protectedMutations) {
      assert.equal(
        (await request(port, method, route, patientToken, body)).status,
        403,
        `${method} ${route}`
      );
    }

    const overview = await request(
      port,
      "GET",
      "/api/admin/overview",
      adminToken
    );
    assert.equal(overview.status, 200);
    assert.equal(overview.body.stats.patients, 3);
    assert.equal(overview.body.stats.verifiedDoctors, 1);
    assert.equal(overview.body.stats.pendingApplications, 1);
    assert.equal(overview.body.stats.appointments, 1);
    assert.equal("healthRecords" in overview.body.stats, false);

    const patients = await request(
      port,
      "GET",
      "/api/admin/patients?page=1&limit=1&search=Panel",
      adminToken
    );
    assert.equal(patients.status, 200);
    assert.equal(patients.body.patients.length, 1);
    assert.equal(patients.body.pagination.total, 3);
    const serializedPatients = JSON.stringify(patients.body);
    assert.equal(serializedPatients.includes("must-not-leak"), false);
    assert.equal(serializedPatients.includes("private-firebase-id"), false);
    assert.equal(serializedPatients.includes("healthRecords"), false);

    const doctors = await request(
      port,
      "GET",
      "/api/admin/doctors?verified=true&search=Panel",
      adminToken
    );
    assert.equal(doctors.status, 200);
    assert.equal(doctors.body.doctors.length, 1);
    assert.equal(JSON.stringify(doctors.body).includes("private-doctor-hiu-id"), false);

    const applications = await request(
      port,
      "GET",
      "/api/admin/applications?status=pending",
      adminToken
    );
    assert.equal(applications.status, 200);
    assert.equal(applications.body.applications.length, 1);

    const appointments = await request(
      port,
      "GET",
      "/api/admin/appointments?status=Confirmed",
      adminToken
    );
    assert.equal(appointments.status, 200);
    assert.equal(appointments.body.appointments.length, 1);
    assert.equal(
      JSON.stringify(appointments.body).includes(
        "PRIVATE_HEALTH_RECORD_SHOULD_NOT_APPEAR"
      ),
      false
    );
    assert.equal(
      JSON.stringify(appointments.body).includes(
        "PRIVATE_MEDICINE_SHOULD_NOT_APPEAR"
      ),
      false
    );

    assert.equal(
      (await request(port, "GET", "/api/admin/emergencies", adminToken)).body
        .emergencies.length,
      1
    );
    assert.equal(
      (await request(port, "GET", "/api/admin/telemedicine", adminToken)).body
        .meetings.length,
      1
    );

    const createdMedicine = await request(
      port,
      "POST",
      "/api/admin/medicines",
      adminToken,
      {
        name: "Catalog Medicine",
        genericName: "Catalog Generic",
        form: "Tablet",
        strength: "10 mg",
      }
    );
    assert.equal(createdMedicine.status, 201);
    const audit = await waitForAudit();
    assert.ok(audit);
    assert.equal(audit.actor.toString(), String(admin._id));
    assert.equal(audit.resource, "medicines");
    assert.equal("password" in audit.toObject(), false);
    const activity = await request(
      port,
      "GET",
      "/api/admin/activity",
      adminToken
    );
    assert.equal(activity.status, 200);
    assert.equal(activity.body.activity.length, 1);
    assert.equal(activity.body.activity[0].actor.email, admin.email);

    const catalog = await request(
      port,
      "GET",
      "/api/admin/medicines?search=Catalog&active=true",
      adminToken
    );
    assert.equal(catalog.status, 200);
    assert.equal(catalog.body.medicines.length, 1);

    const abdmStatus = await request(
      port,
      "GET",
      "/api/admin/abdm/status",
      adminToken
    );
    assert.equal(abdmStatus.status, 200);
    assert.equal("clientSecret" in abdmStatus.body.status, false);
    assert.equal("accessToken" in abdmStatus.body.status, false);
    assert.equal(JSON.stringify(abdmStatus.body).includes("private-doctor-hiu-id"), false);

    const cappedPageSize = await request(
      port,
      "GET",
      "/api/admin/patients?page=1&limit=10000",
      adminToken
    );
    assert.equal(cappedPageSize.body.pagination.limit, 100);
    assert.equal(mongoose.isValidObjectId(cappedPageSize.body.patients[0]._id), true);
  }
);
