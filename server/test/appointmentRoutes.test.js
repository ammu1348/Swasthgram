const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const DoctorApplication = require("../models/DoctorApplication");
const DoctorSchedule = require("../models/DoctorSchedule");
const User = require("../models/User");
const appointmentRoutes = require("../routes/appointmentRoutes");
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

function dateForWeekday(targetDay) {
  const date = new Date(Date.UTC(2099, 0, 1));
  while (date.getUTCDay() !== targetDay) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}

function todayInKolkata() {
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
  const date = `${values.year}-${values.month}-${values.day}`;
  return {
    date,
    dayOfWeek: new Date(`${date}T00:00:00Z`).getUTCDay(),
  };
}

function tokenFor(id, role) {
  return jwt.sign({ id: String(id), role }, process.env.JWT_SECRET);
}

test(
  "appointment API enforces patient access and MongoDB prevents concurrent double booking",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "appointment-routes-test-secret";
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
      dbName: "swasthgram_appointment_test",
    });
    await Promise.all([
      Appointment.init(),
      Doctor.init(),
      DoctorApplication.init(),
      DoctorSchedule.init(),
      User.init(),
    ]);

    const [patient, otherPatient, doctorUser, otherDoctorUser, adminUser] =
      await User.create([
        {
          name: "Patient One",
          email: "patient-one@example.test",
          role: "patient",
        },
        {
          name: "Patient Two",
          email: "patient-two@example.test",
          role: "patient",
        },
        {
          name: "Doctor One",
          email: "doctor-one@example.test",
          role: "doctor",
        },
        {
          name: "Doctor Two",
          email: "doctor-two@example.test",
          role: "doctor",
        },
        {
          name: "Admin",
          email: "admin@example.test",
          role: "admin",
        },
      ]);

    const doctor = await Doctor.create({
      userId: doctorUser._id,
      name: "Verified Doctor",
      hospital: "Swasthgram Clinic",
      specialization: "General",
      experience: 10,
      fee: 500,
      availableDays: ["Monday"],
      availableTime: "09:00-12:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });
    const otherDoctor = await Doctor.create({
      userId: otherDoctorUser._id,
      name: "Other Doctor",
      hospital: "Other Clinic",
      specialization: "Cardiology",
      experience: 12,
      fee: 700,
      availableTime: "09:00-12:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });
    const unverifiedDoctor = await Doctor.create({
      name: "Unverified Doctor",
      hospital: "Clinic",
      specialization: "General",
      experience: 2,
      fee: 300,
      availableTime: "09:00-12:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: false,
    });
    const pastSlotDoctor = await Doctor.create({
      name: "Past Slot Doctor",
      hospital: "Clinic",
      specialization: "General",
      experience: 2,
      fee: 300,
      availableTime: "00:00-23:59",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });
    const unavailableDoctor = await Doctor.create({
      name: "Unavailable Doctor",
      hospital: "Clinic",
      specialization: "General",
      experience: 2,
      fee: 300,
      availableTime: "09:00-12:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Unavailable",
      isVerified: true,
    });
    const pendingApplication = await DoctorApplication.create({
      userId: new mongoose.Types.ObjectId(),
      name: "Pending Doctor",
      specialization: "General",
      qualifications: "MBBS",
      experience: 2,
      hospital: "Clinic",
      registrationNumber: "PENDING-1",
      registrationCouncil: "Council",
      fee: 300,
      city: "Pune",
      state: "Maharashtra",
      status: "pending",
    });
    const unapprovedDoctor = await Doctor.create({
      applicationId: pendingApplication._id,
      name: "Unapproved Doctor",
      hospital: "Clinic",
      specialization: "General",
      experience: 2,
      fee: 300,
      availableTime: "09:00-12:00",
      city: "Pune",
      state: "Maharashtra",
      status: "Available",
      isVerified: true,
    });

    const appointmentDate = dateForWeekday(1);
    await DoctorSchedule.create({
      doctor: doctor._id,
      timeZone: "Asia/Kolkata",
      consultationDurationMinutes: 30,
      workingDays: [
        {
          dayOfWeek: 1,
          startTime: "09:00",
          endTime: "12:00",
          breaks: [{ startTime: "10:00", endTime: "10:30" }],
        },
      ],
    });
    const today = todayInKolkata();
    await DoctorSchedule.create({
      doctor: pastSlotDoctor._id,
      timeZone: "Asia/Kolkata",
      consultationDurationMinutes: 5,
      workingDays: [
        {
          dayOfWeek: today.dayOfWeek,
          startTime: "00:00",
          endTime: "23:59",
          breaks: [],
        },
      ],
    });

    const indexes = await Appointment.collection.indexes();
    const activeSlotIndex = indexes.find(
      (index) => index.key.activeSlotKey === 1
    );
    assert.ok(activeSlotIndex?.unique);
    assert.ok(activeSlotIndex?.sparse);

    const app = express();
    app.use(express.json());
    app.use("/api/appointments", appointmentRoutes);
    app.use("/api/doctors", doctorRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();

    const patientToken = tokenFor(patient._id, "patient");
    const otherPatientToken = tokenFor(otherPatient._id, "patient");
    const doctorToken = tokenFor(doctorUser._id, "doctor");
    const otherDoctorToken = tokenFor(otherDoctorUser._id, "doctor");
    const adminToken = tokenFor(adminUser._id, "admin");
    const validBody = {
      doctorId: String(doctor._id),
      date: appointmentDate,
      slot: "09:00",
    };

    assert.equal(
      (await request(port, "POST", "/api/appointments/book", null, validBody))
        .status,
      401
    );
    assert.equal(
      (
        await request(
          port,
          "POST",
          "/api/appointments/book",
          doctorToken,
          validBody
        )
      ).status,
      403
    );
    assert.equal(
      (
        await request(
          port,
          "POST",
          "/api/appointments/book",
          adminToken,
          validBody
        )
      ).status,
      403
    );

    for (const [invalidBody, expectedStatus] of [
      [{ ...validBody, date: "2000-01-03" }, 400],
      [
        {
          doctorId: String(pastSlotDoctor._id),
          date: today.date,
          slot: "00:00",
        },
        400,
      ],
      [{ ...validBody, slot: "10:00" }, 400],
      [{ ...validBody, slot: "12:00" }, 400],
      [{ ...validBody, date: "2099-02-30" }, 400],
      [{ ...validBody, doctorId: String(unverifiedDoctor._id) }, 404],
      [{ ...validBody, doctorId: String(unavailableDoctor._id) }, 404],
      [{ ...validBody, doctorId: String(unapprovedDoctor._id) }, 404],
      [{ ...validBody, doctorId: String(otherDoctor._id) }, 409],
    ]) {
      const response = await request(
        port,
        "POST",
        "/api/appointments/book",
        patientToken,
        invalidBody
      );
      assert.equal(response.status, expectedStatus);
    }

    const booking = await request(
      port,
      "POST",
      "/api/appointments/book",
      patientToken,
      {
        ...validBody,
        patient: String(otherPatient._id),
        status: "Confirmed",
        hospital: "Client supplied hospital",
        activeSlotKey: "client supplied key",
      }
    );
    assert.equal(booking.status, 201);
    assert.equal(booking.body.appointment.patient, String(patient._id));
    assert.equal(booking.body.appointment.hospital, doctor.hospital);
    assert.equal(booking.body.appointment.status, "Pending");
    assert.equal(booking.body.appointment.activeSlotKey, undefined);

    const storedBooking = await Appointment.findById(
      booking.body.appointment._id
    ).select("+activeSlotKey");
    assert.equal(
      storedBooking.activeSlotKey,
      `${doctor._id}:${appointmentDate}:09:00`
    );

    const duplicateBooking = await request(
      port,
      "POST",
      "/api/appointments/book",
      patientToken,
      validBody
    );
    assert.equal(duplicateBooking.status, 409);
    const takenSlots = await request(
      port,
      "GET",
      `/api/doctors/${doctor._id}/slots?date=${appointmentDate}`,
      null
    );
    assert.equal(takenSlots.status, 200);
    assert.equal(takenSlots.body.slots.includes("09:00"), false);

    const originalFind = Appointment.find;
    let concurrentReads = 0;
    let releaseReads;
    const concurrentReadBarrier = new Promise((resolve) => {
      releaseReads = resolve;
    });
    Appointment.find = async function (filter) {
      const appointments = await originalFind.call(this, filter);
      if (
        String(filter.doctor) === String(doctor._id) &&
        filter.$or?.[0]?.date === appointmentDate
      ) {
        concurrentReads += 1;
        if (concurrentReads === 2) {
          releaseReads();
        }
        await concurrentReadBarrier;
      }
      return appointments;
    };

    let concurrentBookings;
    try {
      concurrentBookings = await Promise.all([
        request(port, "POST", "/api/appointments/book", patientToken, {
          ...validBody,
          slot: "11:00",
        }),
        request(port, "POST", "/api/appointments/book", otherPatientToken, {
          ...validBody,
          slot: "11:00",
        }),
      ]);
    } finally {
      Appointment.find = originalFind;
    }
    assert.deepEqual(
      concurrentBookings.map((response) => response.status).sort(),
      [201, 409]
    );
    assert.equal(
      await Appointment.countDocuments({
        activeSlotKey: `${doctor._id}:${appointmentDate}:11:00`,
      }),
      1
    );

    const appointmentsForOtherPatient = await request(
      port,
      "GET",
      "/api/appointments/my",
      otherPatientToken
    );
    assert.equal(appointmentsForOtherPatient.status, 200);
    const otherPatientBooking = concurrentBookings[1].body.appointment;
    assert.equal(
      appointmentsForOtherPatient.body.appointments.length,
      otherPatientBooking ? 1 : 0
    );
    if (otherPatientBooking) {
      assert.equal(
        appointmentsForOtherPatient.body.appointments[0]._id,
        otherPatientBooking._id
      );
    }

    const patientCannotViewDoctorList = await request(
      port,
      "GET",
      "/api/appointments/doctor",
      patientToken
    );
    assert.equal(patientCannotViewDoctorList.status, 403);
    const doctorCannotViewAdminList = await request(
      port,
      "GET",
      "/api/appointments/admin",
      doctorToken
    );
    assert.equal(doctorCannotViewAdminList.status, 403);

    const doctorAppointments = await request(
      port,
      "GET",
      "/api/appointments/doctor",
      doctorToken
    );
    assert.equal(doctorAppointments.status, 200);
    assert.equal(doctorAppointments.body.appointments.length, 2);
    const otherDoctorAppointments = await request(
      port,
      "GET",
      "/api/appointments/doctor",
      otherDoctorToken
    );
    assert.equal(otherDoctorAppointments.status, 200);
    assert.equal(otherDoctorAppointments.body.appointments.length, 0);

    const adminAppointments = await request(
      port,
      "GET",
      "/api/appointments/admin",
      adminToken
    );
    assert.equal(adminAppointments.status, 200);
    assert.equal(adminAppointments.body.appointments.length, 2);

    const patientCannotCancelAnotherAppointment = await request(
      port,
      "PATCH",
      `/api/appointments/cancel/${booking.body.appointment._id}`,
      otherPatientToken,
      {}
    );
    assert.equal(patientCannotCancelAnotherAppointment.status, 404);
    const doctorCannotCancelAppointment = await request(
      port,
      "PATCH",
      `/api/appointments/cancel/${booking.body.appointment._id}`,
      doctorToken,
      {}
    );
    assert.equal(doctorCannotCancelAppointment.status, 403);

    const cancellation = await request(
      port,
      "PATCH",
      `/api/appointments/cancel/${booking.body.appointment._id}`,
      patientToken,
      {}
    );
    assert.equal(cancellation.status, 200);
    const cancelledAppointment = await Appointment.findById(
      booking.body.appointment._id
    ).select("+activeSlotKey");
    assert.equal(cancelledAppointment.status, "Cancelled");
    assert.equal(cancelledAppointment.activeSlotKey, undefined);
    const releasedSlots = await request(
      port,
      "GET",
      `/api/doctors/${doctor._id}/slots?date=${appointmentDate}`,
      null
    );
    assert.equal(releasedSlots.body.slots.includes("09:00"), true);

    const releasedSlotBooking = await request(
      port,
      "POST",
      "/api/appointments/book",
      patientToken,
      validBody
    );
    assert.equal(releasedSlotBooking.status, 201);

    const legacyPayloadBooking = await request(
      port,
      "POST",
      "/api/appointments/book",
      patientToken,
      {
        doctor: String(doctor._id),
        date: appointmentDate,
        time: "11:30",
      }
    );
    assert.equal(legacyPayloadBooking.status, 201);

    const reschedulePath = `/api/appointments/reschedule/${releasedSlotBooking.body.appointment._id}`;
    assert.equal(
      (
        await request(
          port,
          "PATCH",
          reschedulePath,
          null,
          { date: appointmentDate, slot: "09:30" }
        )
      ).status,
      401
    );
    assert.equal(
      (
        await request(
          port,
          "PATCH",
          reschedulePath,
          doctorToken,
          { date: appointmentDate, slot: "09:30" }
        )
      ).status,
      403
    );
    assert.equal(
      (
        await request(
          port,
          "PATCH",
          reschedulePath,
          otherPatientToken,
          { date: appointmentDate, slot: "09:30" }
        )
      ).status,
      404
    );
    assert.equal(
      (
        await request(
          port,
          "PATCH",
          `/api/appointments/reschedule/${booking.body.appointment._id}`,
          patientToken,
          { date: appointmentDate, slot: "09:30" }
        )
      ).status,
      404,
      "cancelled appointments cannot be rescheduled"
    );

    for (const [date, slot, expectedStatus] of [
      [appointmentDate, "10:00", 400],
      [appointmentDate, "11:00", 409],
      ["2000-01-03", "09:00", 400],
    ]) {
      const response = await request(
        port,
        "PATCH",
        reschedulePath,
        patientToken,
        { date, slot }
      );
      assert.equal(response.status, expectedStatus);
    }

    const appointmentBeforeReschedule = await Appointment.findById(
      releasedSlotBooking.body.appointment._id
    ).select("+activeSlotKey");
    assert.equal(appointmentBeforeReschedule.date, appointmentDate);
    assert.equal(appointmentBeforeReschedule.time, "09:00");
    assert.equal(
      appointmentBeforeReschedule.activeSlotKey,
      `${doctor._id}:${appointmentDate}:09:00`
    );
    const successfulReschedule = await request(
      port,
      "PATCH",
      reschedulePath,
      patientToken,
      {
        date: appointmentDate,
        slot: "09:30",
        doctorId: String(otherDoctor._id),
        patient: String(otherPatient._id),
        status: "Cancelled",
      }
    );
    assert.equal(successfulReschedule.status, 200);
    assert.equal(successfulReschedule.body.appointment.doctor, String(doctor._id));
    assert.equal(successfulReschedule.body.appointment.patient, String(patient._id));
    assert.equal(successfulReschedule.body.appointment.status, "Pending");
    assert.equal(successfulReschedule.body.appointment.date, appointmentDate);
    assert.equal(successfulReschedule.body.appointment.time, "09:30");
    assert.deepEqual(
      successfulReschedule.body.appointment.rescheduleHistory.map(
        ({ oldDate, oldTime, newDate, newTime, changedBy, changedByRole }) => ({
          oldDate,
          oldTime,
          newDate,
          newTime,
          changedBy,
          changedByRole,
        })
      ),
      [
        {
          oldDate: appointmentBeforeReschedule.date,
          oldTime: appointmentBeforeReschedule.time,
          newDate: appointmentDate,
          newTime: "09:30",
          changedBy: String(patient._id),
          changedByRole: "patient",
        },
      ]
    );
    const movedAppointment = await Appointment.findById(
      releasedSlotBooking.body.appointment._id
    ).select("+activeSlotKey");
    assert.equal(
      movedAppointment.activeSlotKey,
      `${doctor._id}:${appointmentDate}:09:30`
    );

    const originalFindForReschedule = Appointment.find;
    let concurrentRescheduleReads = 0;
    let releaseRescheduleReads;
    const rescheduleReadBarrier = new Promise((resolve) => {
      releaseRescheduleReads = resolve;
    });
    Appointment.find = async function (filter) {
      const appointments = await originalFindForReschedule.call(this, filter);
      if (
        String(filter.doctor) === String(doctor._id) &&
        filter.$or?.[0]?.date === appointmentDate
      ) {
        concurrentRescheduleReads += 1;
        if (concurrentRescheduleReads === 2) {
          releaseRescheduleReads();
        }
        await rescheduleReadBarrier;
      }
      return appointments;
    };

    let concurrentReschedules;
    try {
      concurrentReschedules = await Promise.all([
        request(
          port,
          "PATCH",
          `/api/appointments/reschedule/${releasedSlotBooking.body.appointment._id}`,
          patientToken,
          { date: appointmentDate, slot: "10:30" }
        ),
        request(
          port,
          "PATCH",
          `/api/appointments/reschedule/${legacyPayloadBooking.body.appointment._id}`,
          patientToken,
          { date: appointmentDate, slot: "10:30" }
        ),
      ]);
    } finally {
      Appointment.find = originalFindForReschedule;
    }
    assert.deepEqual(
      concurrentReschedules.map((response) => response.status).sort(),
      [200, 409]
    );
    assert.equal(
      await Appointment.countDocuments({
        activeSlotKey: `${doctor._id}:${appointmentDate}:10:30`,
      }),
      1
    );

    const appointmentAfterRace = await Appointment.findById(
      releasedSlotBooking.body.appointment._id
    ).select("+activeSlotKey");
    const legacyAppointmentAfterRace = await Appointment.findById(
      legacyPayloadBooking.body.appointment._id
    ).select("+activeSlotKey");
    const movedIds = concurrentReschedules
      .filter((response) => response.status === 200)
      .map((response) => response.body.appointment._id);
    const failedAppointment =
      movedIds[0] === String(releasedSlotBooking.body.appointment._id)
        ? legacyAppointmentAfterRace
        : appointmentAfterRace;
    const failedAppointmentTime =
      movedIds[0] === String(releasedSlotBooking.body.appointment._id)
        ? "11:30"
        : "09:30";
    assert.equal(failedAppointment.time, failedAppointmentTime);
    assert.equal(
      failedAppointment.activeSlotKey,
      `${doctor._id}:${appointmentDate}:${failedAppointmentTime}`
    );
    assert.equal(
      failedAppointment.rescheduleHistory.length,
      failedAppointmentTime === "09:30" ? 1 : 0
    );

    const adminReschedule = await request(
      port,
      "PATCH",
      `/api/appointments/reschedule/${legacyPayloadBooking.body.appointment._id}`,
      adminToken,
      { date: appointmentDate, slot: "09:00" }
    );
    assert.equal(adminReschedule.status, 200);
    assert.equal(
      adminReschedule.body.appointment.rescheduleHistory.at(-1).changedByRole,
      "admin"
    );

    const adminCancellation = await request(
      port,
      "PATCH",
      `/api/appointments/cancel/${releasedSlotBooking.body.appointment._id}`,
      adminToken,
      {}
    );
    assert.equal(adminCancellation.status, 200);
  }
);
