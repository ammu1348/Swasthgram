import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

function DoctorProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  // ==========================
  // Fetch Doctor Details
  // ==========================
  const fetchDoctor = useCallback(async () => {
    try {
      const isAdmin = user?.role === "admin";
      const isOwnDoctorProfile = user?.role === "doctor" && !id;
      const token = localStorage.getItem("token");
      const res = await axios.get(
        isOwnDoctorProfile
          ? API_BASE_URL + "/api/doctors/me"
          : isAdmin
            ? `${API_BASE_URL}/api/doctors/admin/${id}`
            : `${API_BASE_URL}/api/doctors/${id}`,
        isAdmin || isOwnDoctorProfile
          ? {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          : undefined
      );

      setDoctor(res.data.doctor);
    } catch (error) {
      console.error(error);
      alert(t("doctorProfile.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void Promise.resolve().then(fetchDoctor);
  }, [fetchDoctor]);

  // ==========================
  // Delete Doctor
  // ==========================
  const handleDeleteDoctor = async () => {
    const confirmDelete = window.confirm(
      t("doctorProfile.deleteConfirm")
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `${API_BASE_URL}/api/doctors/${doctor._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/doctors");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        t("doctorProfile.deleteFailed")
      );
    }
  };

  const handleVerificationChange = async () => {
    const isVerified = doctor.isVerified !== true;

    try {
      const token = localStorage.getItem("token");
      const res = await axios.patch(
        `${API_BASE_URL}/api/doctors/admin/${doctor._id}/verification`,
        { isVerified },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setDoctor(res.data.doctor);
      alert(res.data.message);
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
        t("doctorProfile.verificationFailed")
      );
    }
  };

  // ==========================
  // Loading Screen
  // ==========================
  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">{t("doctorProfile.loading")}</div>
      </div>
    );
  }

  // ==========================
  // Doctor Not Found
  // ==========================
  if (!doctor) {
    return (
      <div className="page">
        <div className="empty-state">
          <h2 className="empty-state-title">
            {t("doctorProfile.notFound")}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/doctors")}
            className="btn btn-primary mt-6"
          >
            {t("appointment.viewDoctors")}
          </button>
        </div>
      </div>
    );
  }

  const isAdmin = user?.role === "admin";
  const isOwnDoctorProfile =
    user?.role === "doctor" &&
    String(doctor.userId) === String(user.id);
  const canManageSchedule =
    isAdmin || (isOwnDoctorProfile && doctor.isVerified === true);

  return (
    <div className="page">
      <button
        type="button"
        onClick={() => navigate("/doctors")}
        className="btn btn-ghost mb-4"
      >
        ← {t("appointment.viewDoctors")}
      </button>

      <div className="card mx-auto max-w-5xl">
        <div className="flex flex-col gap-8 md:flex-row">
          {/* Doctor Image */}
          <div className="flex justify-center md:justify-start">
            <img
              src="https://cdn-icons-png.flaticon.com/512/387/387561.png"
              alt={t("doctorProfile.imageAlt")}
              className="h-40 w-40 rounded-full border-4 border-green-600 sm:h-56 sm:w-56"
            />
          </div>

          {/* Doctor Details */}
          <div className="min-w-0 flex-1">
            <h1 className="page-title">👨‍⚕️ {doctor.name}</h1>

            <div className="mt-3 flex flex-wrap gap-2">
              <span
                className={`badge ${
                  doctor.isVerified === true ? "badge-green" : "badge-amber"
                }`}
              >
                {doctor.isVerified === true
                  ? t("doctors.verified")
                  : t("doctors.unverified")}
              </span>
              <span
                className={`badge ${
                  doctor.status === "Available"
                    ? "badge-green"
                    : "badge-gray"
                }`}
              >
                {doctor.status}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-base text-gray-700">
              <p>
                🏥 <b>{t("doctors.hospitalLabel")}</b> {doctor.hospital}
              </p>

              <p>
                ❤️ <b>{t("doctors.specializationLabel")}</b>{" "}
                {doctor.specialization}
              </p>

              <p>
                ⭐ <b>{t("doctors.experienceLabel")}</b>{" "}
                {t("doctors.years", { years: doctor.experience })}
              </p>

              <p>
                💰 <b>{t("doctors.feeLabel")}</b> ₹{doctor.fee}
              </p>

              <p>
                📍 <b>{t("doctors.locationLabel")}</b> {doctor.city},{" "}
                {doctor.state}
              </p>

              <p>
                📅 <b>{t("doctorProfile.availableDays")}</b>{" "}
                {doctor.availableDays?.join(", ")}
              </p>

              <p>
                🕒 <b>{t("doctors.availableTimeLabel")}</b>{" "}
                {doctor.availableTime}
              </p>

              <p>
                ✅ <b>{t("doctorProfile.status")}</b> {doctor.status}
              </p>

              <p>
                <b>{t("doctorProfile.verification")}</b>{" "}
                <span
                  className={
                    doctor.isVerified === true
                      ? "font-semibold text-green-700"
                      : "font-semibold text-amber-700"
                  }
                >
                  {doctor.isVerified === true
                    ? t("doctors.verified")
                    : t("doctors.unverified")}
                </span>
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {doctor.isVerified === true &&
                doctor.status === "Available" && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/doctor/${doctor._id}/availability`)
                    }
                    className="btn btn-secondary"
                  >
                    🕒 {t("doctorProfile.viewSlots")}
                  </button>
                )}
              {canManageSchedule && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/doctor/${doctor._id}/schedule`)
                  }
                  className="btn btn-secondary"
                >
                  📅 {t("doctorProfile.manageAvailability")}
                </button>
              )}
            </div>

            {/* Admin Controls */}
            {user?.role === "admin" && (
              <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-200 pt-6">
                <button
                  type="button"
                  onClick={() => navigate(`/edit-doctor/${doctor._id}`)}
                  className="btn btn-secondary"
                >
                  ✏️ {t("doctorProfile.editDoctor")}
                </button>

                <button
                  type="button"
                  onClick={handleDeleteDoctor}
                  className="btn btn-danger"
                >
                  🗑️ {t("doctorProfile.deleteDoctor")}
                </button>

                <button
                  type="button"
                  onClick={handleVerificationChange}
                  className={
                    doctor.isVerified === true
                      ? "btn btn-accent"
                      : "btn btn-primary"
                  }
                >
                  {doctor.isVerified === true
                    ? t("doctorProfile.markUnverified")
                    : t("doctorProfile.markVerified")}
                </button>
              </div>
            )}

            {user?.role === "doctor" &&
              String(doctor.userId) === String(user.id) && (
                <button
                  type="button"
                  onClick={() => navigate(`/edit-doctor/${doctor._id}`)}
                  className="btn btn-secondary mt-6"
                >
                  ✏️ {t("doctorProfile.editMyProfile")}
                </button>
              )}

            {/* Book Appointment */}
            {doctor.isVerified === true && doctor.status === "Available" && (
              <button
                type="button"
                onClick={() =>
                  navigate("/appointment", {
                    state: {
                      doctor,
                    },
                  })
                }
                className="btn btn-primary mt-6"
              >
                📅 {t("common.bookAppointment")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DoctorProfile;
