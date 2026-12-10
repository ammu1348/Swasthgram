const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Appointment = require("../models/Appointment");
const ChatHistory = require("../models/ChatHistory");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const HealthRecord = require("../models/HealthRecord");
const Medicine = require("../models/Medicine");
const User = require("../models/User");
const dashboardRoutes = require("../routes/dashboardRoutes");

function request(port, path, token) {
  return new Promise((resolve, reject) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method: "GET",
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
    req.end();
  });
}

function tokenFor(id, role) {
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET);
}

function dateInKolkata(offsetDays = 0) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  const date = new Date(
    Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day))
  );
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

test(
  "dashboard routes return accurate role-scoped MongoDB data",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "dashboard-routes-test-secret";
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
      dbName: "swasthgram_dashboard_test",
    });
    await Promise.all([
      Appointment.init(),
      ChatHistory.init(),
      Doctor.init(),
      DoctorApplication.init(),
      HealthRecord.init(),
      Medicine.init(),
      User.init(),
    ]);

    const [
      patient,
      otherPatient,
      doctorUser,
      otherDoctorUser,
      admin,
      asha,
    ] = await User.create([
      {
        name: "Patient One",
        email: "dashboard-patient-one@example.test",
        role: "patient",
      },
      {
        name: "Patient Two",
        email: "dashboard-patient-two@example.test",
        role: "patient",
      },
      {
        name: "Doctor One",
        email: "dashboard-doctor-one@example.test",
        role: "doctor",
      },
      {
        name: "Doctor Two",
        email: "dashboard-doctor-two@example.test",
        role: "doctor",
      },
      {
        name: "Dashboard Admin",
        email: "dashboard-admin@example.test",
        role: "admin",
      },
      {
        name: "Dashboard ASHA",
        email: "dashboard-asha@example.test",
        role: "asha",
      },
    ]);

    const approvedApplication = await DoctorApplication.create({
      userId: doctorUser._id,
      name: "Verified Doctor",
      specialization: "General",
      qualifications: "MBBS",
      experience: 8,
      hospital: "Swasthgram Clinic",
      registrationNumber: "DASH-APPROVED",
      registrationCouncil: "Medical Council",
      fee: 500,
      city: "Pune",
      state: "Maharashtra",
      status: "approved",
    });
    const pendingApplication = await DoctorApplication.create({
      userId: otherPatient._id,
      name: "Pending Applicant",
      specialization: "Cardiology",
      qualifications: "MD",
      experience: 5,
      hospital: "Pending Clinic",
      registrationNumber: "DASH-PENDING",
      registrationCouncil: "Medical Council",
      fee: 700,
      city: "Pune",
      state: "Maharashtra",
      status: "pending",
    });
    const doctor = await Doctor.create({
      userId: doctorUser._id,
      applicationId: approvedApplication._id,
      name: "Verified Doctor",
      hospital: "Swasthgram Clinic",
      specialization: "General",
      experience: 8,
      fee: 500,
      availableTime: "09:00-17:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });
    const otherDoctor = await Doctor.create({
      userId: otherDoctorUser._id,
      name: "Unverified Doctor",
      hospital: "Other Clinic",
      specialization: "Cardiology",
      experience: 5,
      fee: 700,
      availableTime: "09:00-17:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: false,
    });
    await Doctor.create({
      applicationId: pendingApplication._id,
      name: "Pending Doctor Profile",
      hospital: "Pending Clinic",
      specialization: "Cardiology",
      experience: 5,
      fee: 700,
      availableTime: "09:00-17:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });

    const tomorrow = dateInKolkata(1);
    const dayAfter = dateInKolkata(2);
    const today = dateInKolkata();
    await Appointment.create([
      {
        patient: patient._id,
        doctor: doctor._id,
        hospital: doctor.hospital,
        date: tomorrow,
        time: "09:00",
        status: "Pending",
      },
      {
        patient: patient._id,
        doctor: doctor._id,
        hospital: doctor.hospital,
        date: dayAfter,
        time: "09:00",
        status: "Confirmed",
      },
      {
        patient: patient._id,
        doctor: doctor._id,
        hospital: doctor.hospital,
        date: today,
        time: "00:00",
        status: "Confirmed",
      },
      {
        patient: patient._id,
        doctor: doctor._id,
        hospital: doctor.hospital,
        date: dayAfter,
        time: "10:00",
        status: "Cancelled",
      },
      {
        patient: otherPatient._id,
        doctor: doctor._id,
        hospital: doctor.hospital,
        date: tomorrow,
        time: "10:00",
        status: "Confirmed",
      },
      {
        patient: otherPatient._id,
        doctor: otherDoctor._id,
        hospital: otherDoctor.hospital,
        date: tomorrow,
        time: "11:00",
        status: "Pending",
      },
    ]);

    await HealthRecord.create([
      {
        patient: patient._id,
        bloodPressure: "120/80",
        sugarLevel: "95",
        weight: 65,
        temperature: 36.5,
        diagnosis: "Patient One private diagnosis",
        prescription: "Patient One prescription",
      },
      {
        patient: patient._id,
        bloodPressure: "118/78",
        sugarLevel: "90",
        weight: 64,
        temperature: 36.4,
        diagnosis: "Patient One second diagnosis",
        prescription: "Patient One second prescription",
      },
      {
        patient: otherPatient._id,
        bloodPressure: "130/80",
        sugarLevel: "110",
        weight: 72,
        temperature: 36.6,
        diagnosis: "Other patient private diagnosis",
        prescription: "Other patient prescription",
      },
    ]);
    await Medicine.create([
      {
        patient: patient._id,
        medicineName: "Patient One Medicine",
        dosage: "1 tablet",
        timing: "Morning",
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000),
      },
      {
        patient: otherPatient._id,
        medicineName: "Other Patient Medicine",
        dosage: "1 tablet",
        timing: "Night",
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000),
      },
    ]);
    await ChatHistory.create({
      user: patient._id,
      conversationId: "patient-chat",
      title: "Patient One chat",
      message: "private message",
      response: "private response",
    });

    const app = express();
    app.use(express.json());
    app.use("/api/dashboard", dashboardRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    const patientToken = tokenFor(patient._id, "patient");
    const otherPatientToken = tokenFor(otherPatient._id, "patient");
    const doctorToken = tokenFor(doctorUser._id, "doctor");
    const otherDoctorToken = tokenFor(otherDoctorUser._id, "doctor");
    const adminToken = tokenFor(admin._id, "admin");
    const ashaToken = tokenFor(asha._id, "asha");

    assert.equal(
      (await request(port, "/api/dashboard/stats", null)).status,
      401
    );
    assert.equal(
      (await request(port, "/api/dashboard/stats", ashaToken)).status,
      403
    );

    const patientDashboard = await request(
      port,
      "/api/dashboard/stats",
      patientToken
    );
    assert.equal(patientDashboard.status, 200);
    assert.equal(patientDashboard.body.role, "patient");
    assert.deepEqual(patientDashboard.body.stats, {
      upcomingAppointments: 2,
      totalAppointments: 4,
      healthRecords: 2,
      medicines: 1,
    });
    assert.equal(patientDashboard.body.upcomingAppointments.length, 2);
    assert.ok(
      patientDashboard.body.upcomingAppointments.every(
        (appointment) =>
          appointment.id &&
          appointment.doctorName === "Verified Doctor" &&
          !appointment.patientName
      )
    );
    assert.equal("todayAppointments" in patientDashboard.body, false);
    assert.equal("registeredPatients" in patientDashboard.body.stats, false);

    const otherPatientDashboard = await request(
      port,
      "/api/dashboard/stats",
      otherPatientToken
    );
    assert.equal(otherPatientDashboard.status, 200);
    assert.deepEqual(otherPatientDashboard.body.stats, {
      upcomingAppointments: 2,
      totalAppointments: 2,
      healthRecords: 1,
      medicines: 1,
    });

    const patientActivity = await request(
      port,
      "/api/dashboard/activity",
      patientToken
    );
    assert.equal(patientActivity.status, 200);
    assert.ok(
      patientActivity.body.activity.some((item) => item.type === "healthRecord")
    );
    assert.ok(
      patientActivity.body.activity.some((item) => item.type === "medicine")
    );
    assert.ok(
      patientActivity.body.activity.every(
        (item) => !JSON.stringify(item).includes("Other patient")
      )
    );
    assert.ok(
      patientActivity.body.activity.every(
        (item) => !JSON.stringify(item).includes("private diagnosis")
      )
    );

    const doctorDashboard = await request(
      port,
      "/api/dashboard/stats",
      doctorToken
    );
    assert.equal(doctorDashboard.status, 200);
    assert.equal(doctorDashboard.body.role, "doctor");
    assert.deepEqual(doctorDashboard.body.stats, {
      todaysAppointments: 1,
      upcomingAppointments: 3,
      totalAssignedPatients: 2,
      availabilityStatus: "Available",
    });
    assert.equal(doctorDashboard.body.todaysAppointments.length, 1);
    assert.ok(
      doctorDashboard.body.upcomingAppointments.every(
        (appointment) => appointment.patientName && !appointment.diagnosis
      )
    );
    assert.equal("healthRecords" in doctorDashboard.body.stats, false);

    const otherDoctorDashboard = await request(
      port,
      "/api/dashboard/stats",
      otherDoctorToken
    );
    assert.equal(otherDoctorDashboard.status, 200);
    assert.deepEqual(otherDoctorDashboard.body.stats, {
      todaysAppointments: 0,
      upcomingAppointments: 1,
      totalAssignedPatients: 1,
      availabilityStatus: "Not verified",
    });
    assert.ok(
      otherDoctorDashboard.body.upcomingAppointments.every(
        (appointment) => appointment.patientName === "Patient Two"
      )
    );

    const adminDashboard = await request(
      port,
      "/api/dashboard/stats",
      adminToken
    );
    assert.equal(adminDashboard.status, 200);
    assert.equal(adminDashboard.body.role, "admin");
    assert.deepEqual(adminDashboard.body.stats, {
      registeredPatients: 2,
      verifiedDoctors: 1,
      pendingDoctorApplications: 1,
      totalAppointments: 6,
    });
    assert.equal("healthRecords" in adminDashboard.body.stats, false);

    const adminActivity = await request(
      port,
      "/api/dashboard/activity",
      adminToken
    );
    assert.equal(adminActivity.status, 200);
    assert.ok(adminActivity.body.activity.length > 0);
    assert.ok(
      adminActivity.body.activity.every(
        (item) => !JSON.stringify(item).includes("private diagnosis")
      )
    );

    const databaseRoleToken = tokenFor(patient._id, "admin");
    const databaseRoleDashboard = await request(
      port,
      "/api/dashboard/stats",
      databaseRoleToken
    );
    assert.equal(databaseRoleDashboard.status, 200);
    assert.equal(databaseRoleDashboard.body.role, "patient");
    assert.equal(
      "registeredPatients" in databaseRoleDashboard.body.stats,
      false
    );
  }
);
