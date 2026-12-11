"use strict";

/**
 * One-time backfill for doctors who have no DoctorSchedule.
 *
 * Booking slots come only from DoctorSchedule.workingDays, but the
 * admin "Add Doctor" form only saved availableDays/availableTime text
 * on the Doctor record. Doctors added that way showed "No available
 * slots for this date" on every date and could never be booked.
 *
 * This script finds every Doctor without a DoctorSchedule and creates
 * one from their availableDays/availableTime. Doctors who already
 * have a schedule are left untouched, so it is idempotent and safe
 * to re-run. It prints no connection strings or secrets.
 *
 * Usage (run from the project root, with server/.env in place):
 *   node server/scripts/backfill-doctor-schedules.js
 */

const path = require("path");
const mongoose = require("mongoose");

// Load server/.env when present (same convention as the app). This
// only fills in variables that are not already set in the environment.
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const Doctor = require("../models/Doctor");
const DoctorSchedule = require("../models/DoctorSchedule");
const { syncDoctorSchedule } = require("../utils/doctorScheduleSync");

async function main() {
  if (!process.env.MONGO_URI) {
    console.error(
      "Error: MONGO_URI is not set. Run this script with server/.env in place " +
        "or MONGO_URI exported in the environment."
    );
    return 2;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (error) {
    console.error(
      `Error: Could not connect to MongoDB (${error.message}). ` +
        "Check MONGO_URI and that the database is reachable."
    );
    return 1;
  }

  try {
    const scheduledDoctorIds = new Set(
      (await DoctorSchedule.distinct("doctor")).map(String)
    );
    const doctors = await Doctor.find({})
      .select("_id name availableDays availableTime")
      .lean();
    const missing = doctors.filter(
      (doctor) => !scheduledDoctorIds.has(String(doctor._id))
    );

    console.log(
      `Found ${doctors.length} doctor(s); ${missing.length} without a schedule.`
    );

    let synced = 0;
    let skipped = 0;
    for (const doctor of missing) {
      const result = await syncDoctorSchedule(doctor);
      if (result.status === "skipped") {
        skipped += 1;
        console.log(`SKIPPED ${doctor.name} (${doctor._id}): ${result.reason}`);
      } else {
        synced += 1;
        console.log(
          `SYNCED ${doctor.name} (${doctor._id}): ` +
            `${result.workingDays.length} working day(s) created.`
        );
      }
    }

    console.log(
      `Done. ${synced} schedule(s) created, ${skipped} skipped, ` +
        `${doctors.length - missing.length} already had a schedule.`
    );
    return 0;
  } catch (error) {
    console.error(`Error: Backfill failed (${error.message}).`);
    return 1;
  }
}

main()
  .then(async (code) => {
    try {
      await mongoose.disconnect();
    } catch (error) {
      // Disconnect errors after the work is done do not change the outcome.
    }
    process.exit(code);
  })
  .catch(async (error) => {
    console.error(`Error: Backfill failed (${error.message}).`);
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // Ignore disconnect errors on the failure path too.
    }
    process.exit(1);
  });
