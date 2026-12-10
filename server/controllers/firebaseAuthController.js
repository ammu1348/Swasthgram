
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// Generate JWT Token
const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

// Send User Response
const sendResponse = (res, user, message, status = 200) => {
  return res.status(status).json({
    success: true,
    message,
    token: createToken(user),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      authProvider: user.authProvider,
    },
  });
};

// ===============================
// FIREBASE / GOOGLE REGISTER
// ===============================
const registerFirebaseUser = async (req, res) => {
  try {
    const { uid, email, name, emailVerified, signInProvider } =
      req.firebaseUser || {};

    if (!uid || !email) {
      return res.status(400).json({
        success: false,
        message: "Valid Firebase UID and email are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const isGoogleProvider = signInProvider === "google.com";
    const rejectIfRegistered = Boolean(req.body?.rejectIfRegistered);

    const bodyName =
      typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const tokenName = typeof name === "string" ? name.trim() : "";
    const resolvedName =
      bodyName || tokenName || normalizedEmail.split("@")[0] || "User";
    const providerLabel = isGoogleProvider ? "google" : "firebase";

    // 1. Check Firebase UID first
    let user = await User.findOne({
      firebaseUid: uid,
    });

    if (user) {
      if (user.email.toLowerCase() !== normalizedEmail) {
        return res.status(409).json({
          success: false,
          code: "FIREBASE_EMAIL_MISMATCH",
          message: "This Firebase account is already linked to a different email address.",
        });
      }

      if (rejectIfRegistered) {
        return res.status(409).json({
          success: false,
          code: "ALREADY_REGISTERED",
          message: "This email is already registered. Please login.",
        });
      }

      return sendResponse(
        res,
        user,
        isGoogleProvider
          ? "Google account already registered"
          : "Account already registered"
      );
    }

    // 2. Check existing MongoDB account by email
    user = await User.findOne({
      email: normalizedEmail,
    });

    if (user) {
      // Do not overwrite another linked Firebase account
      if (user.firebaseUid && user.firebaseUid !== uid) {
        return res.status(409).json({
          success: false,
          code: "FIREBASE_UID_CONFLICT",
          message: "This email is already linked to another Firebase account.",
        });
      }

      // Security: Never auto-link an existing account unless Firebase email is verified
      if (!emailVerified) {
        return res.status(409).json({
          success: false,
          code: "EMAIL_EXISTS_UNVERIFIED",
          message:
            "An account with this email already exists. Please login with your existing password or verify your email before linking.",
        });
      }

      // Link verified Firebase/Google account while preserving existing ID, role, password & records
      user.firebaseUid = uid;

      if (!user.name && resolvedName) {
        user.name = resolvedName;
      }

      await user.save();

      return sendResponse(
        res,
        user,
        isGoogleProvider
          ? "Google account linked successfully"
          : "Account linked successfully"
      );
    }

    // 3. Create new MongoDB user (email verification is NOT required for brand-new accounts)
    try {
      user = await User.create({
        name: resolvedName,
        email: normalizedEmail,
        firebaseUid: uid,
        authProvider: providerLabel,
        role: "patient",
      });
    } catch (createError) {
      if (createError.code === 11000) {
        const existingByUid = await User.findOne({ firebaseUid: uid });
        if (existingByUid && existingByUid.email.toLowerCase() === normalizedEmail) {
          if (rejectIfRegistered) {
            return res.status(409).json({
              success: false,
              code: "ALREADY_REGISTERED",
              message: "This email is already registered. Please login.",
            });
          }

          return sendResponse(
            res,
            existingByUid,
            isGoogleProvider
              ? "Google account already registered"
              : "Account already registered"
          );
        }

        const keyPattern = createError.keyPattern
          ? Object.keys(createError.keyPattern).join(", ")
          : "email or firebaseUid";
        return res.status(409).json({
          success: false,
          code: "DUPLICATE_ACCOUNT",
          message: `Duplicate account conflict on ${keyPattern}. Please login instead.`,
        });
      }

      throw createError;
    }

    return sendResponse(
      res,
      user,
      isGoogleProvider
        ? "Google registration successful"
        : "Registration successful",
      201
    );
  } catch (error) {
    console.error("Firebase Register Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Firebase registration failed",
    });
  }
};

// ===============================
// FIREBASE / GOOGLE LOGIN
// ===============================
const loginFirebaseUser = async (req, res) => {
  try {
    const { uid, email, name, emailVerified, signInProvider } =
      req.firebaseUser || {};

    if (!uid || !email) {
      return res.status(400).json({
        success: false,
        message: "Valid Firebase UID and email are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const isGoogleProvider = signInProvider === "google.com";

    // 1. Find user by Firebase UID
    let user = await User.findOne({
      firebaseUid: uid,
    });

    if (user) {
      if (user.email.toLowerCase() !== normalizedEmail) {
        return res.status(401).json({
          success: false,
          code: "FIREBASE_EMAIL_MISMATCH",
          message: "Firebase account email does not match registered user email.",
        });
      }

      return sendResponse(
        res,
        user,
        isGoogleProvider ? "Google login successful" : "Login successful"
      );
    }

    // 2. Check existing MongoDB user by email for secure verified-email linking
    const existingByEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (existingByEmail) {
      if (existingByEmail.firebaseUid && existingByEmail.firebaseUid !== uid) {
        return res.status(409).json({
          success: false,
          code: "FIREBASE_UID_CONFLICT",
          message: "This email is already linked to another Firebase account.",
        });
      }

      if (!emailVerified) {
        return res.status(403).json({
          success: false,
          code: "EMAIL_EXISTS_UNVERIFIED",
          message:
            "An account with this email exists, but your Firebase email is not verified. Please login with your existing password or verify your email first.",
        });
      }

      existingByEmail.firebaseUid = uid;
      if (!existingByEmail.name && name) {
        existingByEmail.name = name.trim();
      }
      await existingByEmail.save();

      return sendResponse(
        res,
        existingByEmail,
        isGoogleProvider
          ? "Google account linked and logged in successfully"
          : "Account linked and logged in successfully"
      );
    }

    // 3. Existing users only: never create new accounts during login
    return res.status(404).json({
      success: false,
      code: "ACCOUNT_NOT_REGISTERED",
      message: isGoogleProvider
        ? "Google account not registered. Please register first."
        : "Account not registered. Please register first.",
    });
  } catch (error) {
    console.error("Firebase Login Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Firebase login failed",
    });
  }
};

module.exports = {
  registerFirebaseUser,
  loginFirebaseUser,
};
