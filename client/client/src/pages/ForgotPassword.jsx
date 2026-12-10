import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getFirebaseErrorMessage,
  resetFirebasePassword,
} from "../components/firebaseAuth";

function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      alert(t("auth.enterEmailAlert"));
      return;
    }

    try {
      setLoading(true);
      await resetFirebasePassword(trimmedEmail);
      alert(t("auth.resetEmailSent"));
    } catch (error) {
      console.error("Password Reset Error:", error);
      alert(getFirebaseErrorMessage(error, t("auth.resetFailed")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow flex min-h-screen items-center">
      <div className="card mx-auto w-full max-w-md">
        <h2 className="text-center text-2xl font-bold text-green-800">
          {t("auth.forgotPasswordTitle")}
        </h2>
        <p className="mt-2 text-center text-base text-gray-600">
          {t("auth.enterEmailAlert")}
        </p>

        <form onSubmit={handleReset} className="mt-6 space-y-5">
          <div>
            <label htmlFor="forgot-email" className="field-label">
              {t("auth.emailAddress")}
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.enterEmail")}
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-block"
          >
            {loading ? t("common.pleaseWait") : t("auth.sendResetLink")}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-1 border-t border-gray-200 pt-5">
          <p className="text-base text-gray-700">
            {t("auth.rememberPassword")}{" "}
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

export default ForgotPassword;
