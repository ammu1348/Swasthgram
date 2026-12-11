"use strict";

/**
 * Re-link an existing MongoDB account to a new Firebase project UID.
 *
 * Firebase migration helper. After moving the app to a new Firebase
 * project, an account that already exists in MongoDB is still linked
 * to its OLD Firebase UID, so both register and login answer
 * 409 FIREBASE_UID_CONFLICT ("This email is already linked to another
 * Firebase account"). The verified-email auto-link path cannot help
 * either, because it only runs when no UID is linked yet.
 *
 * This script points that one existing account at the NEW Firebase
 * UID. It changes nothing else: role, name, password and records stay
 * exactly as they are. An admin account stays an admin.
 *
 * Usage (run from the project root, with server/.env in place):
 *   node server/scripts/link-firebase-uid.js user@example.com <new-firebase-uid>
 *
 * Where to find the new UID: Firebase Console -> Authentication ->
 * Users -> click the user -> copy "User UID". Create the Firebase user
 * first (Firebase Console -> Authentication -> Users -> Add user), or
 * register once on the website (the backend will refuse with 409, but
 * the Firebase account itself is created).
 *
 * The account must already exist in MongoDB. The script only changes
 * the firebaseUid of that one existing account and verifies it by
 * re-reading the user afterwards. It creates nothing, prints no
 * passwords, tokens, hashes or connection strings, and writes an
 * AdminAudit entry when possible.
 */

const path = require("path");
const mongoose = require("mongoose");

// Load server/.env when present (same convention as the app). This
// only fills in variables that are not already set in the environment.
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const User = require("../models/User");
const AdminAudit = require("../models/AdminAudit");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Firebase UIDs are opaque strings without whitespace.
const UID_RE = /^[^\s]{10,128}$/;

function usageError(message) {
  if (message) {
    console.error(`Error: ${message}`);
  }
  console.error(
    "Usage: node server/scripts/link-firebase-uid.js <email> <new-firebase-uid>"
  );
  console.error(
    "Example: node server/scripts/link-firebase-uid.js owner@example.com aBcDeFgHiJkLmNoPqRsTuVwXyZ12"
  );
}

async function main() {
  const emailArg = process.argv[2];
  const uidArg = process.argv[3];

  if (!emailArg || !EMAIL_RE.test(emailArg.trim())) {
    usageError(
      emailArg
        ? `"${emailArg}" does not look like a valid email address.`
        : "Missing email address."
    );
    return 2;
  }

  if (!uidArg || !UID_RE.test(uidArg.trim())) {
    usageError(
      uidArg
        ? "The Firebase UID does not look valid (copy the full User UID from Firebase Console -> Authentication -> Users)."
        : "Missing new Firebase UID."
    );
    return 2;
  }

  const email = emailArg.trim().toLowerCase();
  const newUid = uidArg.trim();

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
    const user = await User.findOne({ email }).select(
      "_id name email role firebaseUid"
    );

    if (!user) {
      console.error(
        `Error: No account found for ${email}. ` +
          "The account must exist in MongoDB before it can be re-linked."
      );
      return 1;
    }

    if (user.firebaseUid === newUid) {
      console.log(
        `${user.email} is already linked to this Firebase UID (role: "${user.role}"). No change made.`
      );
      return 0;
    }

    const previousUid = user.firebaseUid || "(none)";
    user.firebaseUid = newUid;
    await user.save();

    try {
      await AdminAudit.create({
        actor: user._id,
        action: "link firebase uid",
        resource: "users",
        resourceId: String(user._id),
        method: "CLI",
        statusCode: 200,
      });
    } catch (auditError) {
      console.warn(
        `Warning: re-link succeeded but the admin audit entry could not be written (${auditError.message}).`
      );
    }

    const verified = await User.findById(user._id).select(
      "email role firebaseUid"
    );
    console.log(
      `Verified: ${verified.email} (role: "${verified.role}") is now linked to the new Firebase UID (was: ${previousUid}).`
    );
    return 0;
  } catch (error) {
    console.error(`Error: Re-link failed (${error.message}).`);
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
    console.error(`Error: Re-link failed (${error.message}).`);
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // Ignore disconnect errors on the failure path too.
    }
    process.exit(1);
  });