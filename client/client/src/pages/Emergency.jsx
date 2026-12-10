import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

const typeBadgeClasses = {
  Ambulance: "badge-red",
  Police: "badge-blue",
  "Fire Brigade": "badge-amber",
  "Blood Bank": "badge-red",
  Hospital: "badge-green",
  Other: "badge-gray",
};

function Emergency() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const user = JSON.parse(localStorage.getItem("user"));

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  // ==========================
  // Fetch Contacts
  // ==========================
  const fetchContacts = useCallback(async () => {
    try {
      const res = await axios.get(
        API_BASE_URL + "/api/emergency"
      );

      setContacts(res.data.emergencies);

    } catch (error) {
      console.error(error);
      alert(t("emergency.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(fetchContacts);
  }, [fetchContacts]);

  // ==========================
  // Delete Contact
  // ==========================
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      t("emergency.confirmDelete")
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `${API_BASE_URL}/api/emergency/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      fetchContacts();

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        t("emergency.deleteFailed")
      );
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">{t("emergency.loading")}</div>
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
        <h1 className="page-title text-red-700">
          {t("emergency.title")}
        </h1>

        {user?.role === "admin" && (
          <button
            type="button"
            onClick={() => navigate("/add-emergency")}
            className="btn btn-danger"
          >
            ＋ {t("emergency.addContact")}
          </button>
        )}
      </div>

      {contacts.length === 0 ? (
        <div className="empty-state">
          <p className="text-5xl" aria-hidden="true">🚨</p>
          <h2 className="empty-state-title mt-4">
            {t("emergency.noContacts")}
          </h2>
          <p className="empty-state-text">
            {t("emergency.addHint")}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {contacts.map((contact) => (
            <article
              key={contact._id}
              className="card card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold break-words text-red-700">
                  🚨 {contact.serviceName}
                </h2>
                <span className={`badge shrink-0 ${typeBadgeClasses[contact.type] || "badge-gray"}`}>
                  {contact.type}
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-base text-gray-700">
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("emergency.phone")}:</dt>
                  <dd className="break-words">{contact.phoneNumber}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("emergency.address")}:</dt>
                  <dd className="break-words">{contact.address}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("emergency.location")}:</dt>
                  <dd className="break-words">{contact.city}, {contact.state}</dd>
                </div>
              </dl>

              <div className="mt-6 flex gap-2">
                <a
                  href={`tel:${contact.phoneNumber}`}
                  className="btn btn-primary flex-1"
                >
                  📞 {t("emergency.call")}
                </a>

                {user?.role === "admin" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/edit-emergency/${contact._id}`)
                      }
                      aria-label={t("common.edit")}
                      className="btn btn-secondary btn-sm"
                    >
                      ✏️ {t("common.edit")}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(contact._id)}
                      aria-label={t("common.delete")}
                      className="btn btn-danger-outline btn-sm"
                    >
                      🗑️ {t("common.delete")}
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Emergency;
