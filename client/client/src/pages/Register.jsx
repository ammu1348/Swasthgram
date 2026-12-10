import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { updateProfile } from "firebase/auth";

import {
  API_BASE_URL,
  getFirebaseErrorMessage,
  loginWithFirebase,
  logoutFromFirebase,
  registerWithFirebase,
  saveAuthSession,
  signInWithGooglePopup,
} from "../components/firebaseAuth";

function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e) => {
    if (errorMessage) {
      setErrorMessage("");
    }
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Firebase Email and Password Registration (with safe partial-registration recovery)
  const handleRegister = async (e) => {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName || !trimmedEmail || formData.password.length < 6) {
      const msg = t("auth.invalidInput");
      setErrorMessage(msg);
      alert(msg);
      return;
    }

    let createdFirebaseUser = null;
    let recoveredPartialUser = false;

    try {
      setLoading(true);
      setErrorMessage("");

      let firebaseUser;

      try {
        // Create Firebase account and update display name
        createdFirebaseUser = await registerWithFirebase(
          trimmedName,
          trimmedEmail,
          formData.password
        );
        firebaseUser = createdFirebaseUser;
      } catch (firebaseError) {
        if (firebaseError?.code !== "auth/email-already-in-use") {
          throw firebaseError;
        }

        // Safe retry: if a prior attempt created the Firebase user but failed before saving in MongoDB,
        // verify password ownership via signInWithEmailAndPassword and complete MongoDB registration.
        firebaseUser = await loginWithFirebase(trimmedEmail, formData.password);
        recoveredPartialUser = true;

        if (trimmedName && firebaseUser.displayName !== trimmedName) {
          await updateProfile(firebaseUser, { displayName: trimmedName });
        }
      }

      // Force refresh token so updated displayName is included
      const firebaseToken = await firebaseUser.getIdToken(true);

      // Register user in MongoDB
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/firebase/register`,
        {
          name: trimmedName,
          rejectIfRegistered: recoveredPartialUser,
        },
        {
          headers: {
            Authorization: `Bearer ${firebaseToken}`,
          },
        }
      );

      saveAuthSession(response.data);

      alert(response.data?.message || t("auth.registrationSuccess"));

      navigate("/dashboard");
    } catch (error) {
      console.error("Email Registration Error:", error);

      // Clean up newly created Firebase user when backend rejects (e.g. 409/4xx)
      // or sign out recovered Firebase session so user can retry safely
      if (createdFirebaseUser && error?.response?.status >= 400 && error?.response?.status < 500) {
        await createdFirebaseUser.delete().catch(() => {});
      } else if (createdFirebaseUser || recoveredPartialUser) {
        await logoutFromFirebase().catch(() => {});
      }

      const msg = getFirebaseErrorMessage(error, t("auth.registrationFailed"));
      setErrorMessage(msg);
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google Registration / Existing Verified Account Linking
  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const firebaseUser = await signInWithGooglePopup();
      const firebaseToken = await firebaseUser.getIdToken();

      // Backend creates new account or links verified existing account
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/firebase/register`,
        {
          name: firebaseUser.displayName || "User",
        },
        {
          headers: {
            Authorization: `Bearer ${firebaseToken}`,
          },
        }
      );

      saveAuthSession(response.data);

      alert(response.data?.message || t("auth.googleRegistrationSuccess"));

      navigate("/dashboard");
    } catch (error) {
      console.error("Google Registration Error:", error);
      await logoutFromFirebase().catch(() => {});

      const msg = getFirebaseErrorMessage(error, t("auth.googleRegistrationFailed"));
      setErrorMessage(msg);
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow flex min-h-screen items-center">
      <div className="card mx-auto w-full max-w-md">
        <h2 className="text-center text-2xl font-bold text-green-800">
          {t("common.register")}
        </h2>
        <p className="mt-2 text-center text-base text-gray-600">
          {t("common.register")} → {t("common.dashboard")}
        </p>

        {errorMessage && (
          <div role="alert" className="alert-error mt-5">
            {errorMessage}
          </div>
        )}

        {/* Email Registration */}
        <form onSubmit={handleRegister} className="mt-6 space-y-5">
          <div>
            <label htmlFor="register-name" className="field-label">
              {t("auth.fullName")}
            </label>
            <input
              id="register-name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder={t("auth.fullName")}
              value={formData.name}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="field-label">
              {t("auth.emailAddress")}
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t("auth.emailAddress")}
              value={formData.email}
              onChange={handleChange}
              required
              className="input"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="field-label">
              {t("auth.password")}
            </label>
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder={t("auth.password")}
              value={formData.password}
              onChange={handleChange}
              minLength={6}
              required
              className="input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-block"
          >
            {loading ? t("common.pleaseWait") : t("common.register")}
          </button>
        </form>

        {/* OR Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="text-sm font-medium text-gray-600">
            {t("common.or")}
          </span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        {/* Google Registration */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="btn btn-secondary btn-block"
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            className="h-5 w-5"
          />
          <span>
            {loading ? t("common.pleaseWait") : t("auth.continueWithGoogle")}
          </span>
        </button>

        {/* Login Link */}
        <div className="mt-6 flex flex-col items-center gap-1 border-t border-gray-200 pt-5">
          <p className="text-base text-gray-700">
            {t("auth.alreadyHaveAccount")}{" "}
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center font-semibold text-green-700 hover:underline"
            >
              {t("common.login")}
            </Link>
          </p>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center px-3 text-base font-semibold text-green-700 hover:underline"
          >
            ← {t("common.home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
