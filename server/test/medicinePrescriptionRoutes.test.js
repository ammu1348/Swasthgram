const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const AbdmRecordShare = require("../models/AbdmRecordShare");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const HealthRecord = require("../models/HealthRecord");
const Medicine = require("../models/Medicine");
const User = require("../models/User");
const medicineRoutes = require("../routes/medicineRoutes");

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

function prescription(patientId, extra = {}) {
  return {
    patientId: String(patientId),
    medicineName: "Example medicine",
    dosage: "1 tablet",
    frequency: "Twice daily",
    duration: "7 days",
    instructions: "Take after meals",
    startDate: "2099-02-01",
    endDate: "2099-02-07",
    ...extra,
  };
}

test(
  "prescription API enforces authorization, ownership, immutability, status, and validation",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "medicine-prescription-test-secret";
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
      dbName: "swasthgram_prescription_test",
    });
    await Promise.all([
      AbdmRecordShare.init(),
      Appointment.init(),
      Doctor.init(),
      HealthRecord.init(),
      Medicine.init(),
      User.init(),
    ]);

    const [patient, otherPatient, doctorUser, otherDoctorUser, unverifiedUser] =
      await User.create([
        {
          name: "Prescription Patient",
          email: "prescription-patient@example.test",
          role: "patient",
        },
        {
          name: "Other Prescription Patient",
          email: "prescription-other-patient@example.test",
          role: "patient",
        },
        {
          name: "Prescription Doctor",
          email: "prescription-doctor@example.test",
          role: "doctor",
        },
        {
          name: "Other Prescription Doctor",
          email: "prescription-other-doctor@example.test",
          role: "doctor",
        },
        {
          name: "Unverified Prescription Doctor",
          email: "prescription-unverified-doctor@example.test",
          role: "doctor",
        },
      ]);
    const [doctor, otherDoctor, unverifiedDoctor] = await Doctor.create([
      {
        userId: doctorUser._id,
        name: "Prescription Doctor",
        hospital: "Swasthgram Clinic",
        specialization: "General",
        experience: 5,
        fee: 500,
        availableTime: "09:00-17:00",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: true,
        abdm: { hiuId: "prescription-doctor-hiu" },
      },
      {
        userId: otherDoctorUser._id,
        name: "Other Prescription Doctor",
        hospital: "Other Clinic",
        specialization: "General",
        experience: 5,
        fee: 500,
        availableTime: "09:00-17:00",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: true,
      },
      {
        userId: unverifiedUser._id,
        name: "Unverified Prescription Doctor",
        hospital: "Other Clinic",
        specialization: "General",
        experience: 5,
        fee: 500,
        availableTime: "09:00-17:00",
        city: "Pune",
        state: "Maharashtra",
        status: "Available",
        isVerified: false,
      },
    ]);

    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: doctor.hospital,
      date: "2099-02-01",
      time: "09:00",
      status: "Confirmed",
    });
    await Appointment.create({
      patient: otherPatient._id,
      doctor: otherDoctor._id,
      hospital: otherDoctor.hospital,
      date: "2099-02-01",
      time: "10:00",
      status: "Confirmed",
    });

    const app = express();
    app.use(express.json());
    app.use("/api/medicines", medicineRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    const patientToken = tokenFor(patient._id, "patient");
    const otherPatientToken = tokenFor(otherPatient._id, "patient");
    const doctorToken = tokenFor(doctorUser._id, "doctor");
    const otherDoctorToken = tokenFor(otherDoctorUser._id, "doctor");
    const unverifiedToken = tokenFor(unverifiedUser._id, "doctor");

    const missingAuthentication = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      null,
      prescription(patient._id, { appointmentId: appointment._id })
    );
    assert.equal(missingAuthentication.status, 401);

    const notDoctor = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      patientToken,
      prescription(patient._id, { appointmentId: appointment._id })
    );
    assert.equal(notDoctor.status, 403);

    const unverifiedIssue = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      unverifiedToken,
      prescription(patient._id, { appointmentId: appointment._id })
    );
    assert.equal(unverifiedIssue.status, 403);

    const crossDoctorIssue = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      otherDoctorToken,
      prescription(patient._id, { appointmentId: appointment._id })
    );
    assert.equal(crossDoctorIssue.status, 403);

    const invalidDosage = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      doctorToken,
      prescription(patient._id, {
        appointmentId: appointment._id,
        dosage: "   ",
      })
    );
    assert.equal(invalidDosage.status, 400);
    const invalidDates = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      doctorToken,
      prescription(patient._id, {
        appointmentId: appointment._id,
        startDate: "2099-02-31",
      })
    );
    assert.equal(invalidDates.status, 400);
    const reversedDates = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      doctorToken,
      prescription(patient._id, {
        appointmentId: appointment._id,
        endDate: "2099-01-31",
      })
    );
    assert.equal(reversedDates.status, 400);

    const created = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      doctorToken,
      prescription(patient._id, { appointmentId: appointment._id })
    );
    assert.equal(created.status, 201);
    assert.equal(created.body.medicine.patient, String(patient._id));
    assert.equal(created.body.medicine.prescribedBy, String(doctor._id));
    assert.equal(created.body.medicine.appointment, String(appointment._id));
    assert.equal(created.body.medicine.authorizationMethod, "appointment");
    assert.equal(created.body.medicine.status, "active");

    const secondDoctorPrescription = await Medicine.create({
      patient: otherPatient._id,
      prescribedBy: otherDoctor._id,
      appointment: (
        await Appointment.findOne({ patient: otherPatient._id })
      )._id,
      authorizationMethod: "appointment",
      medicineName: "Other doctor's medicine",
      dosage: "2 ml",
      frequency: "Once daily",
      duration: "5 days",
      startDate: new Date("2099-02-01T00:00:00.000Z"),
      endDate: new Date("2099-02-05T00:00:00.000Z"),
    });

    const patientMedicines = await request(
      port,
      "GET",
      "/api/medicines/my",
      patientToken
    );
    assert.equal(patientMedicines.status, 200);
    assert.equal(patientMedicines.body.count, 1);
    assert.equal(
      patientMedicines.body.medicines[0]._id,
      created.body.medicine._id
    );
    const isolatedPatientMedicines = await request(
      port,
      "GET",
      "/api/medicines/my",
      otherPatientToken
    );
    assert.equal(isolatedPatientMedicines.status, 200);
    assert.equal(isolatedPatientMedicines.body.count, 1);
    assert.equal(
      isolatedPatientMedicines.body.medicines[0]._id,
      String(secondDoctorPrescription._id)
    );

    const doctorPrescriptions = await request(
      port,
      "GET",
      "/api/medicines/prescriptions/my",
      doctorToken
    );
    assert.equal(doctorPrescriptions.status, 200);
    assert.equal(doctorPrescriptions.body.count, 1);
    assert.equal(
      doctorPrescriptions.body.medicines[0]._id,
      created.body.medicine._id
    );
    const crossDoctorRead = await request(
      port,
      "GET",
      `/api/medicines/${created.body.medicine._id}`,
      otherDoctorToken
    );
    assert.equal(crossDoctorRead.status, 403);

    const patientDetailMutation = await request(
      port,
      "PUT",
      `/api/medicines/${created.body.medicine._id}`,
      patientToken,
      { dosage: "2 tablets" }
    );
    assert.equal(patientDetailMutation.status, 403);
    const otherPatientRead = await request(
      port,
      "GET",
      `/api/medicines/${created.body.medicine._id}`,
      otherPatientToken
    );
    assert.equal(otherPatientRead.status, 404);
    const patientDelete = await request(
      port,
      "DELETE",
      `/api/medicines/${created.body.medicine._id}`,
      patientToken
    );
    assert.equal(patientDelete.status, 403);

    const invalidStatus = await request(
      port,
      "PATCH",
      `/api/medicines/${created.body.medicine._id}/status`,
      patientToken,
      { status: "pending" }
    );
    assert.equal(invalidStatus.status, 400);
    const changedStatus = await request(
      port,
      "PATCH",
      `/api/medicines/${created.body.medicine._id}/status`,
      patientToken,
      { status: "completed" }
    );
    assert.equal(changedStatus.status, 200);
    assert.equal(changedStatus.body.medicine.status, "completed");
    const doctorChangedStatus = await request(
      port,
      "PATCH",
      `/api/medicines/${created.body.medicine._id}/status`,
      doctorToken,
      { status: "discontinued" }
    );
    assert.equal(doctorChangedStatus.status, 200);
    assert.equal(doctorChangedStatus.body.medicine.status, "discontinued");

    const legacyMedicine = await request(
      port,
      "POST",
      "/api/medicines/add",
      patientToken,
      {
        medicineName: "Patient-entered medicine",
        dosage: "1 tablet",
        timing: "Morning",
        startDate: "2099-02-01",
        endDate: "2099-02-07",
        notes: "Existing patient medicine flow",
      }
    );
    assert.equal(legacyMedicine.status, 201);
    assert.equal(legacyMedicine.body.medicine.authorizationMethod, "patient");
    assert.equal(legacyMedicine.body.medicine.status, "active");

    const abdmConsentExpiry = new Date(Date.now() + 60 * 60 * 1000);
    await AbdmRecordShare.create({
      owner: otherPatient._id,
      direction: "hiu",
      transactionId: "prescription-abdm-consent",
      hiuId: doctor.abdm.hiuId,
      status: "RECEIVED",
      consent: {
        accessMode: "VIEW",
        dataEraseAt: abdmConsentExpiry,
        careContexts: [
          {
            patientReference: String(otherPatient._id),
            careContextReference: "prescription-abdm-context",
          },
        ],
      },
    });
    await HealthRecord.create({
      patient: otherPatient._id,
      bloodPressure: "120/80",
      sugarLevel: "95",
      weight: 65,
      temperature: 36.5,
      diagnosis: "ABDM-authorized record",
      prescription: "N/A",
      abdm: {
        source: "abdm",
        careContextReference: "prescription-abdm-context",
        shareTransactionId: "prescription-abdm-consent",
        consentStatus: "GRANTED",
        consentExpiresAt: abdmConsentExpiry,
      },
    });
    const abdmPrescription = await request(
      port,
      "POST",
      "/api/medicines/prescriptions",
      doctorToken,
      prescription(otherPatient._id)
    );
    assert.equal(abdmPrescription.status, 201);
    assert.equal(abdmPrescription.body.medicine.authorizationMethod, "abdm");
    assert.ok(abdmPrescription.body.medicine.abdmAuthorizationRecord);
    const abdmPrescriptionRead = await request(
      port,
      "GET",
      `/api/medicines/${abdmPrescription.body.medicine._id}`,
      doctorToken
    );
    assert.equal(abdmPrescriptionRead.status, 200);
    await HealthRecord.updateOne(
      { patient: otherPatient._id },
      { $set: { "abdm.consentStatus": "REVOKED" } }
    );
    const revokedAbdmPrescriptionRead = await request(
      port,
      "GET",
      `/api/medicines/${abdmPrescription.body.medicine._id}`,
      doctorToken
    );
    assert.equal(revokedAbdmPrescriptionRead.status, 403);
  }
);
