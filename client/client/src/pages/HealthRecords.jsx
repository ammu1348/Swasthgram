import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

const API_URL = API_BASE_URL + "/api/health";
const categories = [
  "Lab Report",
  "Prescription",
  "Scan",
  "Discharge Summary",
  "Other",
];
// Maps the stored (English) category value to its translation key.
// The stored value is still sent to the API unchanged.
const categoryLabelKeys = {
  "Lab Report": "categoryLabReport",
  Prescription: "categoryPrescription",
  Scan: "categoryScan",
  "Discharge Summary": "categoryDischargeSummary",
  Other: "categoryOther",
};

function HealthRecords() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState(categories[0]);

  const categoryLabel = (value) => {
    const key = categoryLabelKeys[value];
    return key ? t(`healthRecords:${key}`) : value;
  };

  const fetchRecords = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecords(res.data.records);
    } catch (error) {
      console.error(error);
      alert(t("healthRecords.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(fetchRecords);
  }, [fetchRecords]);

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!file) {
      alert(t("healthRecords.chooseFile"));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);

    try {
      setUploading(true);
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_URL}/upload`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecords((currentRecords) => [response.data.record, ...currentRecords]);
      setFile(null);
      event.target.reset();
      alert(response.data.message);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || t("healthRecords.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (record) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/download/${record._id}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });
      const downloadUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = record.file.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error(error);
      alert(t("healthRecords.downloadFailed"));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("healthRecords.confirmDelete"))) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(`${API_URL}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecords((currentRecords) =>
        currentRecords.filter((record) => record._id !== id)
      );
      alert(response.data.message);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || t("healthRecords.deleteFailed"));
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">{t("healthRecords.loading")}</div>
      </div>
    );
  }

  return (
    <div className="page">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="btn btn-ghost mb-4"
      >
        ← {t("common.back")} · {t("common.dashboard")}
      </button>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">
            {t("healthRecords.title")}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate("/add-health-record")}
          className="btn btn-primary"
        >
          ＋ {t("healthRecords.addRecord")}
        </button>
      </div>

      <form
        onSubmit={handleUpload}
        className="card mb-8"
      >
        <h2 className="mb-4 text-xl font-bold text-gray-900">
          {t("healthRecords.uploadHeading")}
        </h2>
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <label className="flex-1">
            <span className="field-label">{t("healthRecords.reportFile")}</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="input"
            />
            <span className="hint-text block">
              {t("healthRecords.fileHint")}
            </span>
          </label>
          <label>
            <span className="field-label">{t("healthRecords.category")}</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="input"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {categoryLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="btn btn-primary"
          >
            {uploading ? t("healthRecords.uploading") : t("healthRecords.uploadReport")}
          </button>
        </div>
      </form>

      {records.length === 0 ? (
        <div className="empty-state">
          <p className="text-5xl" aria-hidden="true">🩺</p>
          <h2 className="empty-state-title mt-4">
            {t("healthRecords.noRecords")}
          </h2>
          <p className="empty-state-text">
            {t("healthRecords.noRecordsHint")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/add-health-record")}
            className="btn btn-primary mt-6"
          >
            ＋ {t("healthRecords.addRecord")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {records.map((record) => {
            const isDocument = record.recordType === "document";
            const vitals = [
              { label: t("healthRecords.colBp"), value: record.bloodPressure },
              { label: t("healthRecords.colSugar"), value: record.sugarLevel },
              {
                label: t("healthRecords.colWeight"),
                value: record.weight
                  ? t("healthRecords.weightValue", { weight: record.weight })
                  : "",
              },
              {
                label: t("healthRecords.colTemperature"),
                value: record.temperature
                  ? t("healthRecords.temperatureValue", {
                      temperature: record.temperature,
                    })
                  : "",
              },
            ].filter((item) => item.value);
            return (
              <article key={record._id} className="card card-hover">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold break-words text-gray-900">
                      {isDocument
                        ? record.file?.originalName
                        : record.diagnosis || t("healthRecords.clinicalRecord")}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {new Date(record.recordDate).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <span className="badge badge-green shrink-0">
                    {record.category
                      ? categoryLabel(record.category)
                      : t("healthRecords.clinicalRecord")}
                  </span>
                </div>

                {vitals.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-3">
                    {vitals.map((item) => (
                      <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                        <dt className="text-sm font-semibold text-gray-700">
                          {item.label}
                        </dt>
                        <dd className="mt-1 text-base text-gray-900">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {!isDocument && record.prescription && (
                  <p className="mt-4 text-base text-gray-700">
                    <span className="font-semibold text-gray-900">
                      {t("healthRecords.colPrescription")}:
                    </span>{" "}
                    {record.prescription}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  {isDocument ? (
                    <button
                      type="button"
                      onClick={() => handleDownload(record)}
                      aria-label={t("healthRecords.downloadReport")}
                      className="btn btn-primary btn-sm"
                    >
                      ⬇️ {t("healthRecords.download")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/edit-health-record/${record._id}`)
                      }
                      aria-label={t("healthRecords.editRecord")}
                      className="btn btn-secondary btn-sm"
                    >
                      ✏️ {t("common.edit")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(record._id)}
                    aria-label={t("healthRecords.deleteRecord")}
                    className="btn btn-danger-outline btn-sm"
                  >
                    🗑️ {t("common.delete")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default HealthRecords;
