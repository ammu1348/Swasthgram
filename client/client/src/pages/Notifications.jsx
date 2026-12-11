import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

function formatNotificationDate(value) {
  if (!value) {
    return "";
  }
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function Notifications() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    setLoading(true);
    setError("");

    try {
      const res = await axios.get(`${API_BASE_URL}/api/notifications`, {
        headers,
      });
      const items = res.data?.notifications || [];
      setNotifications(items);

      // Opening the page marks everything as read, so the bell
      // count clears. A failure here never blocks the list.
      if (items.some((item) => !item.read)) {
        try {
          await axios.patch(
            `${API_BASE_URL}/api/notifications/read-all`,
            {},
            { headers }
          );
          setNotifications((current) =>
            current.map((item) => ({ ...item, read: true }))
          );
        } catch (markError) {
          console.error("Mark Notifications Read Error:", markError);
        }
      }
    } catch (loadError) {
      console.error("Load Notifications Error:", loadError);
      setError(
        loadError.response?.data?.message || t("notifications.loadFailed")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(loadNotifications);
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem("token");
    try {
      await axios.patch(
        `${API_BASE_URL}/api/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((current) =>
        current.map((item) => ({ ...item, read: true }))
      );
    } catch (markError) {
      console.error("Mark Notifications Read Error:", markError);
      setError(
        markError.response?.data?.message || t("notifications.loadFailed")
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="page">
        <section className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              {t("notifications.title")}
            </h1>
            <p className="mt-2 text-base text-gray-600">
              {t("notifications.subtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            disabled={loading || notifications.length === 0}
            className="btn btn-primary btn-sm"
          >
            {t("notifications.markAllRead")}
          </button>
        </section>

        {loading ? (
          <div className="loading-state card">
            {t("notifications.loading")}
          </div>
        ) : error ? (
          <div className="alert-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadNotifications()}
              className="btn btn-danger btn-sm mt-3"
            >
              {t("common.retry")}
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">
              {t("notifications.noNotifications")}
            </p>
            <p className="empty-state-text">
              {t("notifications.noNotificationsDesc")}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {notifications.map((item) => (
              <li key={item._id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-gray-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-base text-gray-600">{item.body}</p>
                  </div>
                  {!item.read && (
                    <span className="badge badge-blue">
                      {t("notifications.new")}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm text-gray-600">
                  {formatNotificationDate(item.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="btn btn-secondary"
          >
            {t("notifications.backToDashboard")}
          </button>
        </div>
      </main>
    </div>
  );
}

export default Notifications;
