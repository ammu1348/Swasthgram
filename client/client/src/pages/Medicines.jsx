import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

const statuses = ["active", "completed", "discontinued"];
// Maps the stored (English) status value to its translation key.
// The stored value is still sent to the API unchanged.
const statusLabelKeys = {
  active: "statusActive",
  completed: "statusCompleted",
  discontinued: "statusDiscontinued",
};
const statusBadgeClasses = {
  active: "badge-green",
  completed: "badge-blue",
  discontinued: "badge-gray",
};

function Medicines() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  })();
  const isDoctor = user.role === "doctor";

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMedicines = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const endpoint = isDoctor ? "prescriptions/my" : "my";
      const response = await axios.get(
        `${API_BASE_URL}/api/medicines/${endpoint}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMedicines(response.data.medicines);
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
          t(
            isDoctor
              ? "medicines:loadFailedPrescriptions"
              : "medicines:loadFailedMedicines"
          )
      );
    } finally {
      setLoading(false);
    }
  }, [isDoctor, t]);

  useEffect(() => {
    void Promise.resolve().then(fetchMedicines);
  }, [fetchMedicines]);

  const handleStatusChange = async (medicine, status) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_BASE_URL}/api/medicines/${medicine._id}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMedicines((current) =>
        current.map((item) =>
          item._id === medicine._id
            ? { ...item, status: response.data.medicine.status }
            : item
        )
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || t("medicines.updateStatusFailed"));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("medicines.confirmDelete"))) {
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(
        `${API_BASE_URL}/api/medicines/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(response.data.message);
      await fetchMedicines();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || t("medicines.deleteFailed"));
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">
          {t(
            isDoctor
              ? "medicines:loadingPrescriptions"
              : "medicines:loadingMedicines"
          )}
        </div>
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
        <h1 className="page-title">
          {t(
            isDoctor
              ? "medicines:titlePrescriptions"
              : "medicines:titleMedicines"
          )}
        </h1>
        {!isDoctor && (
          <button
            type="button"
            onClick={() => navigate("/add-medicine")}
            className="btn btn-primary"
          >
            ＋ {t("medicines.addMedicine")}
          </button>
        )}
      </div>

      {!isDoctor && (
        <div className="alert-info mb-6">
          {t("medicines.noReminders")}
        </div>
      )}

      {medicines.length === 0 ? (
        <div className="empty-state">
          <p className="text-5xl" aria-hidden="true">💊</p>
          <h2 className="empty-state-title mt-4">
            {t(
              isDoctor
                ? "medicines:noPrescriptions"
                : "medicines:noMedicines"
            )}
          </h2>
          {!isDoctor && (
            <button
              type="button"
              onClick={() => navigate("/add-medicine")}
              className="btn btn-primary mt-6"
            >
              ＋ {t("medicines.addMedicine")}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {medicines.map((medicine) => {
            const doctorIssued = Boolean(medicine.prescribedBy);
            const details = [
              { label: t("medicines.colDosage"), value: medicine.dosage },
              {
                label: t("medicines.colFrequency"),
                value: medicine.frequency || medicine.timing,
              },
              { label: t("medicines.colDuration"), value: medicine.duration },
              {
                label: t("medicines.colStartDate"),
                value: new Date(medicine.startDate).toLocaleDateString("en-IN"),
              },
              {
                label: t("medicines.colEndDate"),
                value: new Date(medicine.endDate).toLocaleDateString("en-IN"),
              },
            ].filter((item) => item.value);
            return (
              <article key={medicine._id} className="card card-hover">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold break-words text-gray-900">
                      {medicine.medicineName}
                    </h2>
                    {isDoctor && (
                      <p className="mt-1 text-base text-gray-700">
                        {t("medicines.colPatient")}: {medicine.patient?.name || "—"}
                      </p>
                    )}
                  </div>
                  <span
                    className={`badge shrink-0 ${statusBadgeClasses[medicine.status] || "badge-gray"}`}
                  >
                    {t(`medicines:${statusLabelKeys[medicine.status] || "statusActive"}`)}
                  </span>
                </div>

                {details.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-3">
                    {details.map((item) => (
                      <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                        <dt className="text-sm font-semibold text-gray-700">
                          {item.label}
                        </dt>
                        <dd className="mt-1 text-base break-words text-gray-900">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                {(medicine.instructions || medicine.notes) && (
                  <p className="mt-4 text-base text-gray-700">
                    <span className="font-semibold text-gray-900">
                      {t("medicines.colInstructions")}:
                    </span>{" "}
                    {medicine.instructions || medicine.notes}
                  </p>
                )}
                {!isDoctor && doctorIssued && medicine.prescribedBy?.name && (
                  <p className="mt-2 text-sm text-gray-600">
                    {t("medicines.prescribedBy", {
                      name: medicine.prescribedBy.name,
                    })}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${medicine._id}`}>
                    {t("medicines.statusFor", { name: medicine.medicineName })}
                  </label>
                  <select
                    id={`status-${medicine._id}`}
                    aria-label={t("medicines.statusFor", {
                      name: medicine.medicineName,
                    })}
                    value={medicine.status || "active"}
                    onChange={(event) =>
                      void handleStatusChange(medicine, event.target.value)
                    }
                    className="input w-auto min-w-36 capitalize"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {t(`medicines:${statusLabelKeys[status]}`)}
                      </option>
                    ))}
                  </select>
                  {!isDoctor && !doctorIssued && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/edit-medicine/${medicine._id}`)
                        }
                        aria-label={t("medicines.editMedicine")}
                        className="btn btn-secondary btn-sm"
                      >
                        ✏️ {t("common.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(medicine._id)}
                        aria-label={t("medicines.deleteMedicine")}
                        className="btn btn-danger-outline btn-sm"
                      >
                        🗑️ {t("common.delete")}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Medicines;
