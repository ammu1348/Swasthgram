import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

function AIHistory() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const API = API_BASE_URL + "/api";

  useEffect(() => {
    const token = localStorage.getItem("token");

    axios.get(`${API}/chat/history`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        setHistory(res.data.history || []);
      })
      .catch((error) => {
        console.error("History Error:", error);

        setError(
          error.response?.data?.message ||
          t("aiHistory.loadFailed")
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [t]);

  // Open conversation
  const openConversation = (conversationId) => {
    navigate("/ai-chatbot", {
      state: {
        conversationId,
      },
    });
  };

  // Delete conversation
  const deleteConversation = async (conversationId) => {
    const confirmed = window.confirm(
      t("aiHistory.confirmDelete")
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `${API}/chat/history/${conversationId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setHistory((prev) =>
        prev.filter(
          (item) => item._id !== conversationId
        )
      );

    } catch (error) {
      console.error("Delete Error:", error);

      alert(
        error.response?.data?.message ||
        t("aiHistory.deleteFailed")
      );
    }
  };

  // New conversation
  const startNewChat = () => {
    sessionStorage.removeItem("activeConversationId");
    navigate("/ai-chatbot", {
      state: {
        newChat: true,
      },
    });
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

      <div className="mx-auto max-w-4xl">
        <div className="card">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h1 className="page-title">
              {t("aiHistory.title")}
            </h1>

            <button
              type="button"
              onClick={startNewChat}
              className="btn btn-primary"
            >
              ＋ {t("aiHistory.newChat")}
            </button>
          </div>

          {loading ? (
            <div className="loading-state">
              {t("aiHistory.loading")}
            </div>
          ) : error ? (
            <div className="alert-error text-center text-base">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <p className="text-5xl" aria-hidden="true">💬</p>

              <h2 className="empty-state-title mt-4">
                {t("aiHistory.noConversations")}
              </h2>

              <p className="empty-state-text">
                {t("aiHistory.startHint")}
              </p>

              <button
                type="button"
                onClick={startNewChat}
                className="btn btn-primary mt-6"
              >
                ＋ {t("aiHistory.newChat")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <div
                  key={item._id}
                  className="card card-hover bg-gray-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-bold break-words text-gray-900">
                        {item.title || t("aiHistory.previousConversation")}
                      </h2>

                      <p className="mt-2 break-words text-base text-gray-700">
                        {item.lastMessage || t("aiHistory.conversation")}
                      </p>

                      <p className="mt-3 text-sm text-gray-600">
                        {new Date(
                          item.updatedAt
                        ).toLocaleString()}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {t("aiHistory.messageCount", {
                          count: item.messageCount || 0,
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        deleteConversation(item._id)
                      }
                      className="btn btn-danger-outline btn-sm shrink-0"
                      aria-label={t("aiHistory.deleteConversation")}
                    >
                      🗑️ {t("common.delete")}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openConversation(item._id)
                    }
                    className="btn btn-primary mt-4"
                  >
                    {t("aiHistory.openConversation")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIHistory;
