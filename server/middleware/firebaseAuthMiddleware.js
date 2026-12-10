
const { auth } = require("../config/firebaseAdmin");
const User = require("../models/User");

const createFirebaseTokenMiddleware = ({ allowUnlinkedUser = false } = {}) =>
  async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Firebase authentication token required",
      });
    }

    const idToken = authHeader.split(" ")[1]?.trim();

    if (!idToken || idToken === "null" || idToken === "undefined") {
      return res.status(401).json({
        success: false,
        message: "Firebase authentication token required",
      });
    }

    let decodedToken;

    try {
      decodedToken = await auth.verifyIdToken(idToken);
    } catch (error) {
      console.error(
        "Firebase Token Verification Error:",
        error.code || error.message
      );

      return res.status(401).json({
        success: false,
        code: error.code || "FIREBASE_TOKEN_INVALID",
        message: `Invalid or expired Firebase token (${error.code || error.message})`,
      });
    }

    if (!decodedToken.uid) {
      return res.status(401).json({
        success: false,
        message: "Firebase token does not contain a valid user ID",
      });
    }

    req.firebaseUser = {
      uid: decodedToken.uid,
      email: decodedToken.email ? decodedToken.email.toLowerCase().trim() : "",
      name: decodedToken.name || "",
      emailVerified: Boolean(decodedToken.email_verified),
      signInProvider: decodedToken.firebase?.sign_in_provider || "",
    };

    let user;

    try {
      user = await User.findOne({ firebaseUid: decodedToken.uid });
    } catch (error) {
      console.error("Firebase User Lookup Error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to verify linked user account",
      });
    }

    if (!user) {
      if (allowUnlinkedUser) {
        return next();
      }

      return res.status(401).json({
        success: false,
        message: "No linked user account found",
      });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      name: user.name,
      email: user.email,
      authProvider: user.authProvider,
    };

    return next();
  };

const verifyFirebaseToken = createFirebaseTokenMiddleware();
verifyFirebaseToken.forRegistration = createFirebaseTokenMiddleware({
  allowUnlinkedUser: true,
});
verifyFirebaseToken.forLogin = createFirebaseTokenMiddleware({
  allowUnlinkedUser: true,
});

module.exports = verifyFirebaseToken;
