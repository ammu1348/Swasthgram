import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";
import { formatDoctorName } from "../utils/doctorName";

const PRINT_STYLES = `
  @media print {
    .receipt-no-print {
      display: none !important;
    }
    .receipt-page {
      padding: 0 !important;
      background: #ffffff !important;
    }
    .receipt-card {
      box-shadow: none !important;
      border: 1px solid #d1d5db !important;
      margin: 0 !important;
      max-width: 100% !important;
    }
    @page {
      margin: 16mm;
    }
  }
`;

function formatAppointmentDate(value) {
  if (!value) return "";
  const date = String(value).slice(0, 10);
  const parsed = new Date(`${date}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function formatPaymentDate(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function formatAmount(amount, currency) {
  const value = Number(amount || 0);
  if (currency && currency !== "INR") {
    return `${currency} ${value.toFixed(2)}`;
  }
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ReceiptRow({ label, value }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex items-start justify-between gap-6 border-b border-gray-100 py-3 last:border-b-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="break-all text-right text-sm font-semibold text-gray-900">
        {value}
      </span>
    </div>
  );
}

function Receipt() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchReceipt() {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${API_BASE_URL}/api/payments/receipt/${appointmentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (!cancelled) {
          setReceipt(response.data.receipt);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setErrorMessage(
            error.response?.status === 400
              ? t("payment.receipt.notAvailable")
              : error.response?.data?.message ||
                  t("payment.receipt.loadFailed")
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchReceipt();
    return () => {
      cancelled = true;
    };
  }, [appointmentId, t]);

  if (loading) {
    return (
      <div className="page receipt-page">
        <div className="loading-state">{t("payment.receipt.loading")}</div>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="page receipt-page">
        <div className="empty-state">
          <h2 className="empty-state-title">
            {errorMessage || t("payment.receipt.loadFailed")}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/my-appointments")}
            className="btn btn-primary mt-6"
          >
            ← {t("payment.receipt.backToAppointments")}
          </button>
        </div>
      </div>
    );
  }

  const doctorValue = receipt.doctorSpecialization
    ? `${formatDoctorName(receipt.doctorName)} (${receipt.doctorSpecialization})`
    : formatDoctorName(receipt.doctorName);

  return (
    <div className="page receipt-page">
      <style>{PRINT_STYLES}</style>

      <div className="receipt-card relative mx-auto mt-8 w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-24 rotate-[-12deg] rounded-lg border-4 border-green-600 px-4 py-1 text-2xl font-extrabold tracking-widest text-green-600 opacity-80"
        >
          {t("payment.receipt.paidStamp")}
        </div>

        <div className="border-b-2 border-green-600 pb-5 text-center">
          <p className="text-3xl font-extrabold text-green-700">Swasthgram</p>
          <h1 className="mt-2 text-xl font-bold text-gray-900">
            {t("payment.receipt.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("payment.receipt.receiptNumber")}: {receipt.receiptNumber}
          </p>
        </div>

        <div className="mt-4">
          <ReceiptRow
            label={t("payment.receipt.patient")}
            value={receipt.patientName}
          />
          <ReceiptRow
            label={t("payment.receipt.email")}
            value={receipt.patientEmail}
          />
          <ReceiptRow label={t("payment.receipt.doctor")} value={doctorValue} />
          <ReceiptRow
            label={t("payment.receipt.hospital")}
            value={receipt.hospital}
          />
          <ReceiptRow
            label={t("payment.receipt.appointmentDate")}
            value={formatAppointmentDate(receipt.appointmentDate)}
          />
          <ReceiptRow
            label={t("payment.receipt.appointmentTime")}
            value={receipt.appointmentTime ? `${receipt.appointmentTime} IST` : ""}
          />
          <ReceiptRow
            label={t("payment.receipt.appointmentStatus")}
            value={receipt.appointmentStatus}
          />
          <ReceiptRow
            label={t("payment.receipt.paymentDate")}
            value={formatPaymentDate(receipt.paymentDate)}
          />
          <ReceiptRow
            label={t("payment.receipt.paymentId")}
            value={receipt.razorpayPaymentId}
          />
          <ReceiptRow
            label={t("payment.receipt.orderId")}
            value={receipt.razorpayOrderId}
          />
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-green-50 px-5 py-4">
          <span className="text-base font-semibold text-gray-700">
            {t("payment.receipt.amountPaid")}
          </span>
          <span className="text-3xl font-extrabold text-green-700">
            {formatAmount(receipt.amount, receipt.currency)}
          </span>
        </div>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t("payment.receipt.thankYou")}
        </p>
        <p className="mt-1 text-center text-xs text-gray-400">
          {t("payment.receipt.footer")}
        </p>
      </div>

      <div className="receipt-no-print mx-auto mt-6 flex w-full max-w-2xl flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-primary min-h-[44px]"
        >
          🧾 {t("payment.receipt.downloadPrint")}
        </button>
        <button
          type="button"
          onClick={() => navigate("/my-appointments")}
          className="btn btn-secondary min-h-[44px]"
        >
          ← {t("payment.receipt.backToAppointments")}
        </button>
      </div>
    </div>
  );
}

export default Receipt;
