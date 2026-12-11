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
const doctorRoutes = require("../routes/doctorRoutes");
const {
  parseAvailableTime,
  normalizeAvailableDays,
  syncDoctorSchedule,
} = require("../utils/doctorScheduleSync");

test("parseAvailableTime accepts admin form formats and rejects bad ranges", () => {
  assert.deepEqual(parseAvailableTime("09:00 AM - 05:00 PM"), {
    startTime: "09:00",
    endTime: "17:00",
  });
  assert.deepEqual(parseAvailableTime("9 AM - 5 PM"), {
    startTime: "09:00",
    endTime: "17:00",
  });
  assert.deepEqual(parseAvailableTime("09:00 - 17:00"), {
    startTime: "09:00",
    endTime: "17:00",
  });
  assert.deepEqual(parseAvailableTime("09:00-17:00"), {
    startTime: "09:00",
    endTime: "17:00",
  });
  assert.deepEqual(parseAvailableTime(" 10:30 am – 1:15 pm "), {
    startTime: "10:30",
    endTime: "13:15",
  });
  assert.deepEqual(parseAvailableTime("12:00 AM - 12:00 PM"), {
    startTime: "00:00",
    endTime: "12:00",
  });
  assert.deepEqual(parseAvailableTime("00:00-23:59"), {
    startTime: "00:00",
    endTime: "23:59",
  });

  assert.equal(parseAvailableTime("morning to evening"), null);
  assert.equal(parseAvailableTime("09:00 AM"), null);
  assert.equal(parseAvailableTime(""), null);
  assert.equal(parseAvailableTime(undefined), null);
  assert.equal(parseAvailableTime("17:00 - 09:00"), null);
  assert.equal(parseAvailableTime("09:00 AM - 09:00 AM"), null);
  assert.equal(parseAvailableTime("25:00 - 26:00"), null);
  assert.equal(parseAvailableTime("13:00 PM - 05:00 PM"), null);
});

test("normalizeAvailableDays maps names, ignores unknown and duplicates", () => {
  assert.deepEqual(
    normalizeAvailableDays(["Saturday", "monday", "Monday", "Funday", 3]),
    [1, 6]
  );
  assert.deepEqual(normalizeAvailableDays([]), []);
  assert.deepEqual(normalizeAvailableDays(undefined), []);
});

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

test(
  "admin add/update doctor syncs a bookable schedule from availableDays/availableTime",
  { timeout: 120000 },
  async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "doctor-schedule-sync-test-secret";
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
      dbName: "swasthgram_doctor_schedule_sync_test",
    });
    await Promise.all([
      Appointment.init(),
      Doctor.init(),
      DoctorApplication.init(),
      DoctorSchedule.init(),
    ]);

    const app = express();
    app.use(express.json());
    app.use("/api/doctors", doctorRoutes);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    const adminToken = jwt.sign(
      { id: "admin-1", role: "admin" },
      process.env.JWT_SECRET
    );

    const doctorBody = {
      name: "Dr. Sync Test",
      hospital: "City Care Hospital",
      specialization: "General Physician",
      experience: 5,
      fee: 300,
      availableDays: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      availableTime: "09:00 AM - 05:00 PM",
      city: "Gummidipundi",
      state: "TN",
    };

    // Unparseable time with working days is rejected before creation,
    // instead of silently creating an unbookable doctor.
    const rejected = await request(port, "POST", "/api/doctors/add", adminToken, {
      ...doctorBody,
      name: "Dr. Bad Time",
      availableTime: "morning to evening",
    });
    assert.equal(rejected.status, 400);
    assert.equal(
      rejected.body.message,
      "Available time must look like 09:00 AM - 05:00 PM"
    );
    assert.equal(await Doctor.countDocuments({ name: "Dr. Bad Time" }), 0);

    // Admin add creates the DoctorSchedule booking slots come from.
    const added = await request(
      port,
      "POST",
      "/api/doctors/add",
      adminToken,
      doctorBody
    );
    assert.equal(added.status, 201);
    const doctorId = added.body.doctor._id;

    const schedule = await DoctorSchedule.findOne({ doctor: doctorId }).lean();
    assert.ok(schedule, "admin-added doctor must have a schedule");
    assert.equal(schedule.timeZone, "Asia/Kolkata");
    assert.equal(schedule.consultationDurationMinutes, 30);
    assert.deepEqual(
      schedule.workingDays.map(({ dayOfWeek, startTime, endTime }) => ({
        dayOfWeek,
        startTime,
        endTime,
      })),
      [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
        dayOfWeek,
        startTime: "09:00",
        endTime: "17:00",
      }))
    );

    // Public slots endpoint returns real slots on a working day.
    const verified = await request(
      port,
      "PATCH",
      `/api/doctors/admin/${doctorId}/verification`,
      adminToken,
      { isVerified: true }
    );
    assert.equal(verified.status, 200);

    const monday = dateForWeekday(1);
    const slots = await request(
      port,
      "GET",
      `/api/doctors/${doctorId}/slots?date=${monday}`,
      null
    );
    assert.equal(slots.status, 200);
    assert.equal(slots.body.consultationDurationMinutes, 30);
    assert.equal(slots.body.slots[0], "09:00");
    assert.equal(slots.body.slots[slots.body.slots.length - 1], "16:30");
    assert.equal(slots.body.slots.length, 16);

    const sunday = dateForWeekday(0);
    const sundaySlots = await request(
      port,
      "GET",
      `/api/doctors/${doctorId}/slots?date=${sunday}`,
      null
    );
    assert.equal(sundaySlots.status, 200);
    assert.deepEqual(sundaySlots.body.slots, []);

    // A schedule tuned later (duration + break) survives an admin
    // availability edit; only the working window/days are re-synced.
    await DoctorSchedule.findOneAndUpdate(
      { doctor: doctorId },
      {
        consultationDurationMinutes: 45,
        "workingDays.0.breaks": [{ startTime: "11:00", endTime: "11:30" }],
      }
    );

    const updated = await request(
      port,
      "PUT",
      `/api/doctors/${doctorId}`,
      adminToken,
      {
        availableDays: ["Monday", "Wednesday"],
        availableTime: "10:00 AM - 01:00 PM",
      }
    );
    assert.equal(updated.status, 200);

    const resynced = await DoctorSchedule.findOne({ doctor: doctorId }).lean();
    assert.equal(resynced.consultationDurationMinutes, 45);
    assert.deepEqual(
      resynced.workingDays.map(({ dayOfWeek, startTime, endTime }) => ({
        dayOfWeek,
        startTime,
        endTime,
      })),
      [
        { dayOfWeek: 1, startTime: "10:00", endTime: "13:00" },
        { dayOfWeek: 3, startTime: "10:00", endTime: "13:00" },
      ]
    );
    assert.deepEqual(resynced.workingDays[0].breaks, [
      { startTime: "11:00", endTime: "11:30" },
    ]);

    const updatedSlots = await request(
      port,
      "GET",
      `/api/doctors/${doctorId}/slots?date=${monday}`,
      null
    );
    assert.equal(updatedSlots.status, 200);
    assert.equal(updatedSlots.body.consultationDurationMinutes, 45);
    assert.equal(updatedSlots.body.slots[0], "10:00");

    // Bad availability on update is rejected and changes nothing.
    const rejectedUpdate = await request(
      port,
      "PUT",
      `/api/doctors/${doctorId}`,
      adminToken,
      { availableTime: "whenever" }
    );
    assert.equal(rejectedUpdate.status, 400);
    const unchanged = await DoctorSchedule.findOne({ doctor: doctorId }).lean();
    assert.equal(unchanged.workingDays[0].startTime, "10:00");

    // Empty availableDays is intentional: schedule exists, no slots.
    const noDays = await request(port, "POST", "/api/doctors/add", adminToken, {
      ...doctorBody,
      name: "Dr. No Days",
      availableDays: [],
    });
    assert.equal(noDays.status, 201);
    const emptySchedule = await DoctorSchedule.findOne({
      doctor: noDays.body.doctor._id,
    }).lean();
    assert.ok(emptySchedule);
    assert.deepEqual(emptySchedule.workingDays, []);

    // Backfill path: a pre-existing doctor with unusable text is
    // skipped, not given a broken schedule.
    const legacy = await Doctor.create({
      ...doctorBody,
      name: "Dr. Legacy",
      availableTime: "call the hospital",
    });
    const skipped = await syncDoctorSchedule(legacy);
    assert.equal(skipped.status, "skipped");
    assert.equal(
      await DoctorSchedule.countDocuments({ doctor: legacy._id }),
      0
    );

    const backfilled = await syncDoctorSchedule({
      ...legacy.toObject(),
      availableTime: "9 AM - 5 PM",
    });
    assert.equal(backfilled.status, "created");
    assert.equal(backfilled.workingDays.length, 6);
  }
);
