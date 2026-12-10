import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";

import {
  API_BASE_URL,
  getFirebaseErrorMessage,
  loginWithFirebase,
  logoutFromFirebase,
  saveAuthSession,
  signInWithGooglePopup,
} from "../components/firebaseAuth";

function Login() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Save login details
  const saveUserSession = (data) => {
    saveAuthSession(data);
    navigate("/dashboard");
  };

  // Email and Password Login (authenticates existing Firebase or MongoDB users only)
  const handleLogin = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      const msg = t("auth.emailRequired");
      setErrorMessage(msg);
      alert(msg);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      let firebaseUser = null;

      try {
        firebaseUser = await loginWithFirebase(trimmedEmail, password);
      } catch (firebaseError) {
        const shouldFallbackToLocal =
          firebaseError?.code === "auth/user-not-found" ||
          firebaseError?.code === "auth/invalid-credential" ||
          firebaseError?.code === "auth/wrong-password";

        if (!shouldFallbackToLocal) {
          throw firebaseError;
        }
      }

      if (firebaseUser) {
        const firebaseToken = await firebaseUser.getIdToken();

        try {
          const res = await axios.post(
            `${API_BASE_URL}/api/auth/firebase/login`,
            {},
            {
              headers: {
                Authorization: `Bearer ${firebaseToken}`,
              },
            }
          );

          saveUserSession(res.data);
          alert(res.data?.message || t("auth.loginSuccess"));
          return;
        } catch (backendError) {
          await logoutFromFirebase().catch(() => {});
          throw backendError;
        }
      }

      // Fallback for existing MongoDB email/password accounts
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: trimmedEmail,
        password,
      });

      saveUserSession(res.data);
      alert(res.data?.message || t("auth.loginSuccess"));
    } catch (error) {
      console.error("Login Error:", error);
      const msg = getFirebaseErrorMessage(error, t("auth.loginFailed"));
      setErrorMessage(msg);
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google Login (existing registered users or verified existing MongoDB email linking only)
  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const firebaseUser = await signInWithGooglePopup();
      const firebaseToken = await firebaseUser.getIdToken();

      const response = await axios.post(
        `${API_BASE_URL}/api/auth/firebase/login`,
        {},
        {
          headers: {
            Authorization: `Bearer ${firebaseToken}`,
          },
        }
      );

      saveUserSession(response.data);
      alert(response.data?.message || t("auth.googleLoginSuccess"));
    } catch (error) {
      console.error("Google Login Error:", error);
      await logoutFromFirebase().catch(() => {});

      const msg = getFirebaseErrorMessage(error, t("auth.googleLoginFailed"));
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
          {t("common.login")}
        </h2>
        <p className="mt-2 text-center text-base text-gray-600">
          {t("common.login")} → {t("common.dashboard")}
        </p>

        {errorMessage && (
          <div role="alert" className="alert-error mt-5">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-5">
          <div>
            <label htmlFor="login-email" className="field-label">
              {t("auth.emailAddress")}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.enterEmail")}
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">
              {t("auth.password")}
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder={t("auth.enterPassword")}
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-block"
          >
            {loading ? t("common.pleaseWait") : t("common.login")}
          </button>
        </form>

        <button
          type="button"
          onClick={() => navigate("/forgot-password")}
          className="btn btn-ghost btn-block mt-3"
        >
          {t("auth.forgotPassword")}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="text-sm font-medium text-gray-600">
            {t("common.or")}
          </span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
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

        <div className="mt-6 flex flex-col items-center gap-1 border-t border-gray-200 pt-5">
          <Link
            to="/register"
            className="inline-flex min-h-[44px] items-center px-3 text-base font-semibold text-green-700 hover:underline"
          >
            {t("common.register")}
          </Link>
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

export default Login;
