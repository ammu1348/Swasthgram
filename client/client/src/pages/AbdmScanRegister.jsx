import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

function AbdmScanRegister() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [body, setBody] = useState(`{
  "acknowledgement": {
    "abhaAddress": "",
    "status": "SUCCESS",
    "profile": {
      "context": "",
      "tokenNumber": "",
      "expiry": 180
    }
  },
  "response": {
    "requestId": ""
  }
}`);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${API_BASE_URL}/api/abdm/scan-register/local/transactions`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setTransactions(response.data.transactions || []);
      } catch (fetchError) {
        setError(fetchError.response?.data?.message || "Failed to load scan-register history");
      }
    };
    fetchTransactions();
  }, []);

  const submit = async () => {
    setError("");
    setResult(null);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_BASE_URL}/api/abdm/scan-register/on-share`,
        JSON.parse(body),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResult(response.data);
    } catch (submitError) {
      setError(
        submitError.response?.data?.message ||
        submitError.message ||
        "Scan-register request failed"
      );
    }
  };

  return (
    <div className="page">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="btn btn-ghost mb-4"
      >
        ← {t("common.back")} · {t("common.dashboard")}
      </button>

      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="page-title">ABDM Scan and Register</h1>
          <p className="page-subtitle">
            {t("dashboard.menuAbdmScanRegisterDesc")}
          </p>
        </div>

        <div className="card space-y-4">
          <p className="text-base text-gray-600">
            Counter response for a verified ABDM profile share. This UI never creates or links a local account without an existing-match decision.
          </p>
          <div>
            <label className="field-label" htmlFor="abdm-body">Request body (JSON)</label>
            <textarea
              id="abdm-body"
              className="input font-mono text-sm"
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={submit}
            className="btn btn-primary"
          >
            Submit HIP On-Share Response
          </button>
          {error && <div className="alert-error text-base">{error}</div>}
          {result && (
            <pre className="overflow-auto rounded-xl bg-gray-100 p-3 text-sm text-gray-900">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>
        <div className="card">
          <h2 className="mb-3 text-xl font-bold text-gray-900">Local Counter Transactions</h2>
          {transactions.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">No local scan-register transactions yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((transaction) => (
                <div key={transaction._id} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="text-base text-gray-700">
                    <span className="font-semibold text-gray-900">Status:</span>{" "}
                    <span className="badge badge-blue">{transaction.status}</span>
                  </p>
                  <p className="mt-2 text-base text-gray-700"><strong className="text-gray-900">HIP:</strong> {transaction.hipId}</p>
                  <p className="mt-2 text-base text-gray-700"><strong className="text-gray-900">Counter:</strong> {transaction.context}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AbdmScanRegister;
