import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

// Keep in sync with EMERGENCY_SYMPTOMS in ml-service/main.py. The warning
// must show as soon as such a symptom is selected, before any result.
const EMERGENCY_SYMPTOMS = new Set([
  "chest_pain",
  "breathlessness",
  "coma",
  "altered_sensorium",
  "slurred_speech",
  "weakness_of_one_body_side",
  "stomach_bleeding",
  "bloody_stool",
  "blood_in_sputum",
  "fast_heart_rate",
  "palpitations",
]);

function authHeaders() {
  const token = localStorage.getItem("token");
  return { Authorization: `Bearer ${token}` };
}

function prettySymptom(symptom) {
  return symptom.replaceAll("_", " ");
}

export default function SymptomChecker() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("symptoms");
  const [allSymptoms, setAllSymptoms] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const [riskForm, setRiskForm] = useState({
    age: "",
    glucose: "",
    bloodPressure: "",
    heightCm: "",
    weightKg: "",
    pregnancies: "",
  });
  const [riskResult, setRiskResult] = useState(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskError, setRiskError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadSymptoms() {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/ml/symptoms`, {
          headers: authHeaders(),
        });
        if (!cancelled) setAllSymptoms(res.data.symptoms || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || t("symptomChecker.loadFailed")
          );
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    }
    loadSymptoms();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleSymptoms = useMemo(() => {
    const query = search.trim().toLowerCase().replaceAll(" ", "_");
    const pool = query
      ? allSymptoms.filter((s) => s.includes(query))
      : allSymptoms;
    return pool.slice(0, 60);
  }, [allSymptoms, search]);

  const emergencySelected = selected.filter((s) =>
    EMERGENCY_SYMPTOMS.has(s)
  );

  function toggleSymptom(symptom) {
    setSelected((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom]
    );
  }

  async function checkSymptoms() {
    setChecking(true);
    setError("");
    setResult(null);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/ml/predict/symptoms`,
        { symptoms: selected },
        { headers: authHeaders() }
      );
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || t("symptomChecker.checkFailed"));
    } finally {
      setChecking(false);
    }
  }

  async function checkRisk(event) {
    event.preventDefault();
    setRiskLoading(true);
    setRiskError("");
    setRiskResult(null);
    try {
      const heightM = Number(riskForm.heightCm) / 100;
      const bmi =
        heightM > 0 ? Number(riskForm.weightKg) / (heightM * heightM) : NaN;
      if (!bmi || Number.isNaN(bmi)) {
        setRiskError(t("symptomChecker.riskInvalidBmi"));
        return;
      }
      const res = await axios.post(
        `${API_BASE_URL}/api/ml/predict/diabetes-risk`,
        {
          age: Number(riskForm.age),
          glucose: Number(riskForm.glucose),
          bloodPressure: Number(riskForm.bloodPressure),
          bmi: Math.round(bmi * 10) / 10,
          pregnancies: Number(riskForm.pregnancies) || 0,
        },
        { headers: authHeaders() }
      );
      setRiskResult(res.data);
    } catch (err) {
      setRiskError(
        err.response?.data?.message || t("symptomChecker.checkFailed")
      );
    } finally {
      setRiskLoading(false);
    }
  }

  const riskColor =
    riskResult?.risk_level === "high"
      ? "bg-red-50 text-red-800 border-red-200"
      : riskResult?.risk_level === "moderate"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-green-50 text-green-800 border-green-200";

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="page">
        <section className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            🤖 {t("symptomChecker.title")}
          </h1>
          <p className="mt-2 text-base text-gray-600">
            {t("symptomChecker.subtitle")}
          </p>
        </section>

        <div className="alert-warning mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          ⚠️ {t("symptomChecker.disclaimer")}
        </div>

        <div className="mb-6 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("symptoms")}
            className={`btn ${tab === "symptoms" ? "btn-primary" : "btn-secondary"}`}
          >
            {t("symptomChecker.tabSymptoms")}
          </button>
          <button
            type="button"
            onClick={() => setTab("risk")}
            className={`btn ${tab === "risk" ? "btn-primary" : "btn-secondary"}`}
          >
            {t("symptomChecker.tabRisk")}
          </button>
        </div>

        {tab === "symptoms" ? (
          <section className="card p-5">
            {emergencySelected.length > 0 && (
              <div className="mb-5 rounded-xl border border-red-300 bg-red-50 p-4 font-semibold text-red-800">
                🚑 {t("symptomChecker.emergencyWarning")}
              </div>
            )}

            <label className="field-label" htmlFor="symptom-search">
              {t("symptomChecker.searchLabel")}
            </label>
            <input
              id="symptom-search"
              className="field-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("symptomChecker.searchPlaceholder")}
            />

            {loadingList ? (
              <p className="mt-4 text-gray-600">
                {t("symptomChecker.loadingSymptoms")}
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {visibleSymptoms.map((symptom) => {
                  const active = selected.includes(symptom);
                  return (
                    <button
                      key={symptom}
                      type="button"
                      onClick={() => toggleSymptom(symptom)}
                      className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-medium capitalize ${
                        active
                          ? "border-green-700 bg-green-700 text-white"
                          : "border-gray-300 bg-white text-gray-800"
                      }`}
                    >
                      {prettySymptom(symptom)}
                    </button>
                  );
                })}
              </div>
            )}

            {selected.length > 0 && (
              <p className="mt-4 text-sm text-gray-600">
                {t("symptomChecker.selectedCount", {
                  count: selected.length,
                })}
                {": "}
                <span className="capitalize">
                  {selected.map(prettySymptom).join(", ")}
                </span>
              </p>
            )}

            {error && <div className="alert-error mt-4">{error}</div>}

            <button
              type="button"
              disabled={selected.length === 0 || checking}
              onClick={checkSymptoms}
              className="btn btn-primary mt-5 min-h-[44px] disabled:opacity-50"
            >
              {checking
                ? t("symptomChecker.checking")
                : t("symptomChecker.checkButton")}
            </button>
            <p className="mt-2 text-sm text-gray-500">
              {t("symptomChecker.slowNote")}
            </p>

            {result?.emergency_warning && (
              <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 font-semibold text-red-800">
                🚑 {result.emergency_warning}
              </div>
            )}

            {result?.predictions?.length > 0 && (
              <div className="mt-6 space-y-4">
                <h2 className="text-lg font-bold text-gray-900">
                  {t("symptomChecker.possibleConditions")}
                </h2>
                {result.predictions.map((prediction) => (
                  <article
                    key={prediction.condition}
                    className="rounded-xl border border-gray-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-900">
                        {prediction.condition}
                      </h3>
                      <span className="text-sm font-semibold text-green-800">
                        {Math.round(prediction.probability * 100)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 rounded-full bg-gray-100">
                      <div
                        className="h-2.5 rounded-full bg-green-600"
                        style={{
                          width: `${Math.max(2, Math.round(prediction.probability * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-gray-600">
                      {t("symptomChecker.seeDoctor")}:{" "}
                      <b>{prediction.specialization}</b>
                      {prediction.urgency === "high" && (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-800">
                          {t("symptomChecker.urgent")}
                        </span>
                      )}
                    </p>
                    <Link
                      to="/doctors"
                      className="btn btn-primary btn-sm mt-3 inline-flex min-h-[44px] items-center"
                    >
                      {t("symptomChecker.bookDoctor")}
                    </Link>
                  </article>
                ))}
                <p className="text-sm text-gray-500">{result.disclaimer}</p>
              </div>
            )}
          </section>
        ) : (
          <section className="card p-5">
            <h2 className="text-lg font-bold text-gray-900">
              {t("symptomChecker.riskTitle")}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {t("symptomChecker.riskSubtitle")}
            </p>
            <form onSubmit={checkRisk} className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                ["age", t("symptomChecker.riskAge"), true],
                ["glucose", t("symptomChecker.riskGlucose"), true],
                ["bloodPressure", t("symptomChecker.riskBp"), true],
                ["heightCm", t("symptomChecker.riskHeight"), true],
                ["weightKg", t("symptomChecker.riskWeight"), true],
                ["pregnancies", t("symptomChecker.riskPregnancies"), false],
              ].map(([field, label, required]) => (
                <div key={field}>
                  <label className="field-label" htmlFor={`risk-${field}`}>
                    {label}
                  </label>
                  <input
                    id={`risk-${field}`}
                    className="field-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    required={required}
                    value={riskForm[field]}
                    onChange={(e) =>
                      setRiskForm((prev) => ({
                        ...prev,
                        [field]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
              <div className="sm:col-span-2">
                {riskError && <div className="alert-error mb-3">{riskError}</div>}
                <button
                  type="submit"
                  disabled={riskLoading}
                  className="btn btn-primary min-h-[44px] disabled:opacity-50"
                >
                  {riskLoading
                    ? t("symptomChecker.checking")
                    : t("symptomChecker.riskButton")}
                </button>
                <p className="mt-2 text-sm text-gray-500">
                  {t("symptomChecker.slowNote")}
                </p>
              </div>
            </form>

            {riskResult && (
              <div className={`mt-5 rounded-xl border p-4 ${riskColor}`}>
                <p className="text-lg font-bold capitalize">
                  {t("symptomChecker.riskLevel")}:{" "}
                  {t(`symptomChecker.risk_${riskResult.risk_level}`)} (
                  {Math.round(riskResult.risk_probability * 100)}%)
                </p>
                <p className="mt-1">{riskResult.advice}</p>
                <p className="mt-2 text-sm">{riskResult.disclaimer}</p>
                <Link
                  to="/doctors"
                  className="btn btn-primary btn-sm mt-3 inline-flex min-h-[44px] items-center"
                >
                  {t("symptomChecker.bookDoctor")}
                </Link>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
