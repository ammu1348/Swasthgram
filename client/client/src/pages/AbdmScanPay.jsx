import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

const emptyBodies = {
  share: '{\n  "intent": "OPEN_PAYMENT_ORDER",\n  "metaData": { "hipId": "", "counterId": "" },\n  "profile": { "patient": {} }\n}',
  selection: '{\n  "intent": "PAYMENT_ORDER",\n  "openOrderRequestId": "",\n  "abhaAddress": "",\n  "procedures": []\n}',
  status: '{\n  "queryStatus": {\n    "orderNumber": "",\n    "abhaAddress": "",\n    "openOrderRequestId": ""\n  }\n}',
  notify: '{\n  "acknowledgement": {\n    "status": "PENDING",\n    "abhaAddress": "",\n    "transactionId": "",\n    "orderNumber": "",\n    "openOrderRequestId": "",\n    "paymentDate": "",\n    "paymentRecipetLink": ""\n  }\n}',
};

function AbdmScanPay() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [action, setAction] = useState("share");
  const [body, setBody] = useState(emptyBodies.share);
  const [hiuId, setHiuId] = useState("");
  const [hipId, setHipId] = useState("");
  const [phrToken, setPhrToken] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${API_BASE_URL}/api/abdm/scan-pay/local/orders`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setOrders(response.data.orders || []);
      } catch (fetchError) {
        setError(fetchError.response?.data?.message || "Failed to load scan-pay history");
      }
    };
    fetchOrders();
  }, []);

  const selectAction = (nextAction) => {
    setAction(nextAction);
    setBody(emptyBodies[nextAction]);
    setError("");
    setResult(null);
  };

  const submit = async () => {
    setError("");
    setResult(null);
    try {
      const parsedBody = JSON.parse(body);
      const token = localStorage.getItem("token");
      const headers = {
        Authorization: `Bearer ${token}`,
      };
      if (hiuId) headers["X-HIU-ID"] = hiuId;
      if (hipId) headers["X-HIP-ID"] = hipId;
      if (phrToken) headers["X-AUTH-TOKEN"] = phrToken;

      const paths = {
        share: "/api/abdm/scan-pay/open-order/share",
        selection: "/api/abdm/scan-pay/selection",
        status: "/api/abdm/scan-pay/order-status",
        notify: "/api/abdm/scan-pay/notify",
      };
      const response = await axios.post(
        `${API_BASE_URL}${paths[action]}`,
        parsedBody,
        { headers }
      );
      setResult(response.data);
    } catch (submitError) {
      setError(
        submitError.response?.data?.message ||
        submitError.message ||
        "Scan-and-pay request failed"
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
          <h1 className="page-title">ABDM Scan and Pay</h1>
          <p className="page-subtitle">
            {t("dashboard.menuAbdmScanPayDesc")}
          </p>
        </div>

        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scan and pay actions">
            {[
              ["share", "Share Open Order"],
              ["selection", "Submit Selection"],
              ["status", "Check Status"],
              ["notify", "Payment Notify"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={action === key}
                onClick={() => selectAction(key)}
                className={`btn ${action === key ? "btn-primary" : "btn-secondary"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="field-label" htmlFor="hiuId">X-HIU-ID</label>
              <input
                id="hiuId"
                className="input"
                placeholder="X-HIU-ID"
                value={hiuId}
                onChange={(event) => setHiuId(event.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="hipId">X-HIP-ID</label>
              <input
                id="hipId"
                className="input"
                placeholder="X-HIP-ID"
                value={hipId}
                onChange={(event) => setHipId(event.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="phrToken">ABDM PHR X-AUTH-TOKEN</label>
              <input
                id="phrToken"
                className="input"
                type="password"
                placeholder="ABDM PHR X-AUTH-TOKEN"
                value={phrToken}
                onChange={(event) => setPhrToken(event.target.value)}
              />
            </div>
          </div>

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
            Submit to ABDM Gateway
          </button>

          {error && <div className="alert-error text-base">{error}</div>}
          {result && (
            <pre className="overflow-auto rounded-xl bg-gray-100 p-3 text-sm text-gray-900">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>

        <div className="card">
          <h2 className="mb-3 text-xl font-bold text-gray-900">Local Scan-Pay History</h2>
          {orders.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">No local scan-pay transactions yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order._id} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="text-base text-gray-700">
                    <span className="font-semibold text-gray-900">Status:</span>{" "}
                    <span className="badge badge-blue">{order.status}</span>
                  </p>
                  <p className="mt-2 text-base text-gray-700"><strong className="text-gray-900">Intent:</strong> {order.intent}</p>
                  <p className="mt-2 text-base text-gray-700"><strong className="text-gray-900">Order:</strong> {order.orderNumber || "Pending"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AbdmScanPay;
