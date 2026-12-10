const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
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
const User = require("../models/User");
const healthRoutes = require("../routes/healthRoutes");
const healthRecordStorage = require("../services/healthRecordStorage");

function request(port, route, { method = "GET", token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const requestHeaders = { ...headers };
    let requestBody = body;
    if (body && !Buffer.isBuffer(body)) {
      requestBody = Buffer.from(JSON.stringify(body));
      requestHeaders["Content-Type"] = "application/json";
    }
    if (requestBody) {
      requestHeaders["Content-Length"] = requestBody.length;
    }
    if (token) requestHeaders.Authorization = `Bearer ${token}`;

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: route,
        method,
        headers: requestHeaders,
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const responseBody = Buffer.concat(chunks);
          const contentType = res.headers["content-type"] || "";
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: contentType.includes("application/json")
              ? JSON.parse(responseBody.toString("utf8"))
              : responseBody,
          });
        });
      }
    );
    req.on("error", reject);
    req.end(requestBody);
  });
}

function multipartReport({ filename = "report.pdf", mimeType = "application/pdf", content, category = "Lab Report" } = {}) {
  const boundary = "----swasthgram-health-record-test-boundary";
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="category"\r\n\r\n${category}\r\n`
    ),
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
    ),
    content,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return {
    body,
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
  };
}

function tokenFor(id, role) {
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET);
}

test(
  "health-record routes privately upload, download, authorize, and delete reports",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    const previousStoragePath = process.env.HEALTH_RECORD_STORAGE_DIR;
    process.env.JWT_SECRET = "health-record-routes-test-secret";
    delete process.env.HEALTH_RECORD_STORAGE_DIR;
    const storageRoot = await fs.mkdtemp(
      path.join(os.tmpdir(), "swasthgram-private-records-")
    );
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
      await fs.rm(storageRoot, { recursive: true, force: true });
      if (previousSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousSecret;
      }
      if (previousStoragePath === undefined) {
        delete process.env.HEALTH_RECORD_STORAGE_DIR;
      } else {
        process.env.HEALTH_RECORD_STORAGE_DIR = previousStoragePath;
      }
    });

    await mongoose.connect(mongoServer.getUri(), {
      dbName: "swasthgram_health_records_test",
    });
    await Promise.all([
      AbdmRecordShare.init(),
      Appointment.init(),
      Doctor.init(),
      HealthRecord.init(),
      User.init(),
    ]);

    const [patient, otherPatient, doctorUser, otherDoctorUser] =
      await User.create([
        {
          name: "Record Patient",
          email: "health-record-patient@example.test",
          role: "patient",
        },
        {
          name: "Other Record Patient",
          email: "health-record-other-patient@example.test",
          role: "patient",
        },
        {
          name: "Authorized Record Doctor",
          email: "health-record-doctor@example.test",
          role: "doctor",
        },
        {
          name: "Unauthorized Record Doctor",
          email: "health-record-other-doctor@example.test",
          role: "doctor",
        },
      ]);
    const [doctor, otherDoctor] = await Doctor.create([
      {
        userId: doctorUser._id,
        name: "Authorized Record Doctor",
        hospital: "Swasthgram Clinic",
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
        userId: otherDoctorUser._id,
        name: "Unauthorized Record Doctor",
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
    ]);

    await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      hospital: doctor.hospital,
      date: "2026-12-08",
      time: "09:00",
      status: "Confirmed",
    });

    const app = express();
    app.use(express.json());
    app.use("/api/health", healthRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    const patientToken = tokenFor(patient._id, "patient");
    const otherPatientToken = tokenFor(otherPatient._id, "patient");
    const doctorToken = tokenFor(doctorUser._id, "doctor");
    const otherDoctorToken = tokenFor(otherDoctorUser._id, "doctor");
    const pdf = Buffer.from("%PDF-1.7\nreport data\n%%EOF\n");
    const report = multipartReport({ content: pdf });

    const unconfiguredUpload = await request(port, "/api/health/upload", {
      method: "POST",
      token: patientToken,
      body: report.body,
      headers: report.headers,
    });
    assert.equal(unconfiguredUpload.status, 503);
    assert.match(
      unconfiguredUpload.body.message,
      /HEALTH_RECORD_STORAGE_DIR/
    );

    process.env.HEALTH_RECORD_STORAGE_DIR = storageRoot;
    const unauthenticatedUpload = await request(port, "/api/health/upload", {
      method: "POST",
      body: report.body,
      headers: report.headers,
    });
    assert.equal(unauthenticatedUpload.status, 401);

    const uploaded = await request(port, "/api/health/upload", {
      method: "POST",
      token: patientToken,
      body: report.body,
      headers: report.headers,
    });
    assert.equal(uploaded.status, 201);
    assert.equal(uploaded.body.record.category, "Lab Report");
    assert.equal(uploaded.body.record.file.mimeType, "application/pdf");
    assert.equal(uploaded.body.record.file.size, pdf.length);
    assert.equal("storageKey" in uploaded.body.record.file, false);
    const recordId = uploaded.body.record._id;
    const databaseRecord = await HealthRecord.findById(recordId).select(
      "+file.storageKey"
    );
    assert.ok(databaseRecord.file.storageKey);
    assert.equal(
      await fs.readFile(path.join(storageRoot, databaseRecord.file.storageKey), "utf8"),
      pdf.toString("utf8")
    );

    const invalidContent = multipartReport({
      filename: "report.pdf",
      content: Buffer.from("not actually a PDF"),
    });
    const rejectedUpload = await request(port, "/api/health/upload", {
      method: "POST",
      token: patientToken,
      body: invalidContent.body,
      headers: invalidContent.headers,
    });
    assert.equal(rejectedUpload.status, 400);
    const oversizedReport = multipartReport({
      content: Buffer.alloc(10 * 1024 * 1024 + 1),
    });
    const oversizedUpload = await request(port, "/api/health/upload", {
      method: "POST",
      token: patientToken,
      body: oversizedReport.body,
      headers: oversizedReport.headers,
    });
    assert.equal(oversizedUpload.status, 413);

    const patientRecords = await request(port, "/api/health/my", {
      token: patientToken,
    });
    assert.equal(patientRecords.status, 200);
    assert.equal(patientRecords.body.count, 1);
    assert.equal("storageKey" in patientRecords.body.records[0].file, false);

    const downloaded = await request(port, `/api/health/download/${recordId}`, {
      token: patientToken,
    });
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.headers["content-type"], "application/pdf");
    assert.equal(downloaded.headers["cache-control"], "private, no-store");
    assert.deepEqual(downloaded.body, pdf);

    const otherPatientDownload = await request(
      port,
      `/api/health/download/${recordId}`,
      { token: otherPatientToken }
    );
    assert.equal(otherPatientDownload.status, 404);
    const otherPatientDelete = await request(
      port,
      `/api/health/${recordId}`,
      { method: "DELETE", token: otherPatientToken }
    );
    assert.equal(otherPatientDelete.status, 404);
    const unauthenticatedDownload = await request(
      port,
      `/api/health/download/${recordId}`
    );
    assert.equal(unauthenticatedDownload.status, 401);

    const unauthorizedDoctorRecords = await request(
      port,
      `/api/health/patient/${patient._id}`,
      { token: otherDoctorToken }
    );
    assert.equal(unauthorizedDoctorRecords.status, 403);
    const unauthorizedDoctorDownload = await request(
      port,
      `/api/health/download/${recordId}`,
      { token: otherDoctorToken }
    );
    assert.equal(unauthorizedDoctorDownload.status, 403);
    const authorizedDoctorRecords = await request(
      port,
      `/api/health/patient/${patient._id}`,
      { token: doctorToken }
    );
    assert.equal(authorizedDoctorRecords.status, 200);
    assert.equal(authorizedDoctorRecords.body.count, 1);
    const authorizedDoctorDownload = await request(
      port,
      `/api/health/download/${recordId}`,
      { token: doctorToken }
    );
    assert.equal(authorizedDoctorDownload.status, 200);
    assert.deepEqual(authorizedDoctorDownload.body, pdf);

    await otherDoctor.updateOne({
      $set: { "abdm.hiuId": "consented-health-information-user" },
    });
    const consentExpiry = new Date(Date.now() + 60 * 60 * 1000);
    await AbdmRecordShare.create({
      owner: otherPatient._id,
      direction: "hiu",
      transactionId: "health-record-consent-test",
      hiuId: "consented-health-information-user",
      status: "RECEIVED",
      consent: {
        accessMode: "VIEW",
        dataEraseAt: consentExpiry,
        careContexts: [
          {
            patientReference: String(otherPatient._id),
            careContextReference: "health-record-consent-context",
          },
        ],
      },
    });
    const consentedRecord = await HealthRecord.create({
      patient: otherPatient._id,
      bloodPressure: "120/80",
      sugarLevel: "95",
      weight: 65,
      temperature: 36.5,
      diagnosis: "Consented record",
      prescription: "No prescription",
      abdm: {
        source: "abdm",
        careContextReference: "health-record-consent-context",
        shareTransactionId: "health-record-consent-test",
        consentStatus: "GRANTED",
        consentExpiresAt: consentExpiry,
      },
    });
    const consentAuthorizedRecords = await request(
      port,
      `/api/health/patient/${otherPatient._id}`,
      { token: otherDoctorToken }
    );
    assert.equal(consentAuthorizedRecords.status, 200);
    assert.equal(consentAuthorizedRecords.body.count, 1);
    assert.equal(
      consentAuthorizedRecords.body.records[0]._id,
      String(consentedRecord._id)
    );
    await HealthRecord.updateOne(
      { _id: consentedRecord._id },
      { $set: { "abdm.consentStatus": "REVOKED" } }
    );
    const revokedConsentRecords = await request(
      port,
      `/api/health/patient/${otherPatient._id}`,
      { token: otherDoctorToken }
    );
    assert.equal(revokedConsentRecords.status, 403);

    const deleted = await request(port, `/api/health/${recordId}`, {
      method: "DELETE",
      token: patientToken,
    });
    assert.equal(deleted.status, 200);
    await assert.rejects(
      fs.access(path.join(storageRoot, databaseRecord.file.storageKey)),
      { code: "ENOENT" }
    );
    assert.equal(await HealthRecord.findById(recordId), null);
  }
);
