
const fs = require("fs");
const path = require("path");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

/**
 * Load Firebase Admin credentials from environment variables first,
 * falling back to local firebase-service-account.json if present.
 */
const loadServiceAccount = () => {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  const localPath = path.join(__dirname, "..", "firebase-service-account.json");
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }

  throw new Error(
    "Firebase Admin credentials are missing. Configure environment variables or server/firebase-service-account.json."
  );
};

const firebaseApp =
  getApps().length === 0
    ? initializeApp({
        credential: cert(loadServiceAccount()),
      })
    : getApps()[0];

const auth = getAuth(firebaseApp);

module.exports = { auth };
