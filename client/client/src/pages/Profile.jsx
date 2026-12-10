import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

function Profile() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const user = JSON.parse(localStorage.getItem("user"));

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==========================
  // Fetch Profile
  // ==========================
  const fetchProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        API_BASE_URL + "/api/profile/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setProfile(res.data.profile);

    } catch (error) {
      console.error(error);
      alert(t("profile.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchProfile);
  }, [fetchProfile]);

  // ==========================
  // Delete Profile
  // ==========================
  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      t("profile.deleteConfirm")
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        API_BASE_URL + "/api/profile/delete",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/dashboard");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        t("profile.deleteFailed")
      );
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">{t("profile.loading")}</div>
      </div>
    );
  }

  const details = [
    { label: t("profile.age"), value: profile?.age || "-" },
    { label: t("profile.gender"), value: profile?.gender || "-" },
    { label: t("profile.phone"), value: profile?.phone || "-" },
    { label: t("profile.bloodGroup"), value: profile?.bloodGroup || "-" },
    {
      label: t("profile.address"),
      value: profile?.address || "-",
      wide: true,
    },
    {
      label: t("profile.emergencyContact"),
      value: profile?.emergencyContact || "-",
      wide: true,
    },
  ];

  return (
    <div className="page-narrow">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="btn btn-ghost mb-4"
      >
        ← {t("common.back")} · {t("common.dashboard")}
      </button>

      <div className="card">
        <div className="flex flex-col items-center text-center">
          <img
            src={
              profile?.profileImage
                ? profile.profileImage
                : "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"
            }
            alt={t("profile.imageAlt")}
            className="h-36 w-36 rounded-full border-4 border-green-600"
          />

          <h1 className="page-title mt-4">
            {user?.name}
          </h1>

          <p className="mt-2 text-base text-gray-600">
            {user?.email}
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {details.map((item) => (
            <div
              key={item.label}
              className={`rounded-xl bg-gray-50 p-4 ${item.wide ? "md:col-span-2" : ""}`}
            >
              <h3 className="text-sm font-semibold text-gray-700">{item.label}</h3>
              <p className="mt-1 text-base break-words text-gray-900">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate("/edit-profile")}
            className="btn btn-primary flex-1"
          >
            ✏️ {t("profile.editProfile")}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="btn btn-danger flex-1"
          >
            🗑️ {t("profile.deleteProfile")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Profile;
