import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";
import { formatDoctorName } from "../utils/doctorName";

function AIChatbot() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);

  const [conversationId, setConversationId] = useState(
    () => sessionStorage.getItem("activeConversationId") || null
  );

  const chatEndRef = useRef(null);

  const API = API_BASE_URL + "/api";

  // Auto scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [chat, loading]);

  // Start a new conversation
  const newChat = () => {
    setMessage("");
    setChat([]);
    setDoctors([]);
    setConversationId(null);

    sessionStorage.removeItem("activeConversationId");
  };

  // Load an existing conversation
  const loadConversation = async (id) => {
    try {
      if (!id) return;

      const token = localStorage.getItem("token");

      if (!token) {
        alert(t("aiChatbot.loginAgain"));
        return;
      }

      setLoading(true);
      setChat([]);
      setDoctors([]);

      const response = await axios.get(
        `${API}/chat/history/${encodeURIComponent(id)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const conversation = response.data.conversation || [];

      const messages = conversation.flatMap((item) => [
        {
          sender: "user",
          text: item.message,
        },
        {
          sender: "ai",
          text: item.response,
        },
      ]);

      setChat(messages);
      setConversationId(id);

      sessionStorage.setItem("activeConversationId", id);
    } catch (error) {
      console.error("Load Conversation Error:", error);

      alert(
        error.response?.data?.message ||
        t("aiChatbot.loadConversationFailed")
      );
    } finally {
      setLoading(false);
    }
  };

  // Open conversation from History page
  useEffect(() => {
    if (location.state?.conversationId) {
      loadConversation(location.state.conversationId);
    } else if (location.state?.newChat) {
      newChat();
    }
  }, [location.key, location.state?.conversationId, location.state?.newChat]);

  // Book Appointment
  const bookAppointment = (doctor) => {
    navigate("/appointment", {
      state: {
        doctor,
      },
    });
  };

  // Send AI message
  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userText = message.trim();

    setChat((prev) => [
      ...prev,
      {
        sender: "user",
        text: userText,
      },
    ]);

    setMessage("");
    setLoading(true);
    setDoctors([]);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error(t("aiChatbot.loginAgain"));
      }

      const response = await axios.post(
        `${API}/ai/chat`,
        {
          message: userText,
          conversationId,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = response.data;

      // Save conversation ID
      if (data.conversationId) {
        setConversationId(data.conversationId);

        sessionStorage.setItem(
          "activeConversationId",
          data.conversationId
        );
      }

      // Display AI response
      setChat((prev) => [
        ...prev,
        {
          sender: "ai",
          text: data.reply || t("aiChatbot.noResponse"),
        },
      ]);

      // Display recommended doctors
      if (data.doctorRecommendation) {
        setDoctors(data.doctors || []);
      }
    } catch (error) {
      console.error("AI ERROR:", error);

      setChat((prev) => [
        ...prev,
        {
          sender: "ai",
          text:
            error.response?.data?.message ||
            error.message ||
            t("aiChatbot.serviceUnavailable"),
        },
      ]);
    } finally {
      setLoading(false);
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

      <div className="mx-auto w-full max-w-3xl">
        <div className="card">
          {/* Header */}
          <h1 className="page-title text-center">
            {t("aiChatbot.title")}
          </h1>

          {/* Navigation */}
          <div className="mb-4 mt-6 flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={newChat}
              disabled={loading}
              className="btn btn-primary"
            >
              ＋ {t("aiChatbot.newChat")}
            </button>

            <button
              type="button"
              onClick={() => navigate("/ai-history")}
              className="btn btn-secondary"
            >
              💬 {t("aiChatbot.chatHistory")}
            </button>
          </div>

          {/* Chat Window */}
          <div className="h-[500px] overflow-y-auto rounded-2xl border border-gray-200 bg-gray-50 p-4">

            {chat.length === 0 && !loading && (
              <div className="empty-state mt-20 border-0 bg-transparent py-8">
                <p className="text-5xl" aria-hidden="true">🤖</p>
                <p className="empty-state-title mt-4">
                  {t("aiChatbot.emptyGreeting")}
                </p>
                <p className="empty-state-text">
                  {t("aiChatbot.emptyHint")}
                </p>
              </div>
            )}

            {chat.map((item, index) => (
              <div
                key={index}
                className={`mb-4 flex ${
                  item.sender === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl p-4 text-base leading-relaxed sm:max-w-[75%] ${
                    item.sender === "user"
                      ? "bg-green-700 text-white"
                      : "border border-gray-200 bg-white text-gray-900 shadow-sm"
                  }`}
                >
                  {item.sender === "ai" && "🤖 "}
                  {item.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="w-fit rounded-2xl border border-gray-200 bg-white p-4 text-base text-gray-700 shadow-sm">
                {t("aiChatbot.thinking")}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Doctor Recommendations */}
          {doctors.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-3 text-xl font-bold text-gray-900">
                {t("aiChatbot.recommendedDoctors")}
              </h2>

              {doctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className="card card-hover mb-3"
                >
                  <h3 className="text-lg font-bold text-gray-900">
                    {formatDoctorName(doctor.name)}
                  </h3>

                  <p className="mt-2 text-base text-gray-700">🏥 {doctor.hospital}</p>
                  <p className="text-base text-gray-700">🩺 {doctor.specialization}</p>
                  <p className="text-base text-gray-700">{t("aiChatbot.experience", { years: doctor.experience })}</p>
                  <p className="text-base text-gray-700">{t("aiChatbot.fee", { fee: doctor.fee })}</p>
                  <p className="text-base text-gray-700">📍 {doctor.city}, {doctor.state}</p>

                  <button
                    type="button"
                    onClick={() => bookAppointment(doctor)}
                    className="btn btn-primary mt-4"
                  >
                    📅 {t("common.bookAppointment")}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Message Input */}
          <form
            className="mt-4 flex gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <label className="sr-only" htmlFor="ai-message">
              {t("aiChatbot.inputPlaceholder")}
            </label>
            <input
              id="ai-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("aiChatbot.inputPlaceholder")}
              className="input flex-1"
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !message.trim()}
              className="btn btn-primary"
            >
              {loading ? t("aiChatbot.wait") : `➤ ${t("common.send")}`}
            </button>
          </form>

          {/* Disclaimer */}
          <p className="mt-4 text-center text-sm text-gray-600">
            {t("aiChatbot.disclaimer")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default AIChatbot;
