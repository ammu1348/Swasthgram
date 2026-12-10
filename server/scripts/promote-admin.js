"use strict";

/**
 * One-time first-admin promotion script.
 *
 * Public registration can never create an admin (registerUser always
 * creates a "patient"), and there is no public admin-creation endpoint,
 * so the very first admin must be promoted by the project owner from
 * the command line, against the real database.
 *
 * Usage (run from the project root, with server/.env in place):
 *   node server/scripts/promote-admin.js user@example.com
 *
 * The account must already be registered (as a patient). The script
 * only changes the role of that one existing account to "admin" and
 * verifies it by re-reading the user afterwards. It creates nothing,
 * prints no passwords, tokens, hashes or connection strings, and
 * writes an AdminAudit entry when possible.
 */

const path = require("path");
const mongoose = require("mongoose");

// Load server/.env when present (same convention as the app). This
// only fills in variables that are not already set in the environment.
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const User = require("../models/User");
const AdminAudit = require("../models/AdminAudit");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function usageError(message) {
  if (message) {
    console.error(`Error: ${message}`);
  }
  console.error("Usage: node server/scripts/promote-admin.js <email>");
  console.error("Example: node server/scripts/promote-admin.js owner@example.com");
}

async function main() {
  const emailArg = process.argv[2];

  if (!emailArg || !EMAIL_RE.test(emailArg.trim())) {
    usageError(
      emailArg
        ? `"${emailArg}" does not look like a valid email address.`
        : "Missing email address."
    );
    return 2;
  }

  const email = emailArg.trim().toLowerCase();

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
    const user = await User.findOne({ email }).select("_id name email role");

    if (!user) {
      console.error(
        `Error: No account found for ${email}. ` +
          "The account must register first (as a patient) before it can be promoted."
      );
      return 1;
    }

    if (user.role === "admin") {
      console.log(`${user.email} is already an admin. No change made.`);
      return 0;
    }

    const previousRole = user.role;
    user.role = "admin";
    await user.save();

    try {
      await AdminAudit.create({
        actor: user._id,
        action: "promote admin",
        resource: "users",
        resourceId: String(user._id),
        method: "CLI",
        statusCode: 200,
      });
    } catch (auditError) {
      console.warn(
        `Warning: promotion succeeded but the admin audit entry could not be written (${auditError.message}).`
      );
    }

    const verified = await User.findById(user._id).select("email role");
    console.log(
      `Verified: ${verified.email} is now "${verified.role}" (was "${previousRole}").`
    );
    return 0;
  } catch (error) {
    console.error(`Error: Promotion failed (${error.message}).`);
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
    console.error(`Error: Promotion failed (${error.message}).`);
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // Ignore disconnect errors on the failure path too.
    }
    process.exit(1);
  });
