import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { API_BASE_URL } from "../config";

function Doctors() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem("user"));

  const [doctors, setDoctors] = useState([]);
  const [unverifiedDoctors, setUnverifiedDoctors] = useState([]);
  // Full-page loading is only for the very first load. While searching,
  // the previous results stay on screen with a small indicator, so the
  // search box never disappears while the user is typing.
  const [initialLoading, setInitialLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showUnverified, setShowUnverified] = useState(false);

  // Search & Filter inputs (update instantly so typing feels normal)
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [hospital, setHospital] = useState("");
  const [specialization, setSpecialization] = useState("");

  // The filters actually sent to the API. They update 400ms after the
  // user stops typing, so one API call is made per pause, not per letter.
  const [debouncedFilters, setDebouncedFilters] = useState({
    search: "",
    city: "",
    hospital: "",
    specialization: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters((previous) =>
        previous.search === search &&
        previous.city === city &&
        previous.hospital === hospital &&
        previous.specialization === specialization
          ? previous
          : { search, city, hospital, specialization }
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [search, city, hospital, specialization]);

  // Ignore slow earlier responses so they cannot overwrite newer results.
  const requestSequence = useRef(0);
  const loadFailedMessage = useRef("");
  loadFailedMessage.current = t("doctors.loadFailed");
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const sequence = ++requestSequence.current;
    const adminUnverifiedView = showUnverified && isAdmin;

    const fetchDoctors = async () => {
      setSearching(true);
      try {
        const res = await axios.get(
          adminUnverifiedView
            ? API_BASE_URL + "/api/doctors/admin/unverified"
            : API_BASE_URL + "/api/doctors",
          {
            params: debouncedFilters,
            ...(adminUnverifiedView
              ? {
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
                }
              : {}),
          }
        );

        if (sequence !== requestSequence.current) return;

        if (adminUnverifiedView) {
          setUnverifiedDoctors(res.data.doctors);
        } else {
          setDoctors(res.data.doctors);
        }
        setLoadError("");
      } catch (error) {
        if (sequence !== requestSequence.current) return;
        console.error(error);
        // Keep the previous results visible; show a small error note
        // instead of blocking the page with an alert.
        setLoadError(loadFailedMessage.current);
      } finally {
        if (sequence === requestSequence.current) {
          setSearching(false);
          setInitialLoading(false);
        }
      }
    };

    void fetchDoctors();
  }, [debouncedFilters, showUnverified, isAdmin]);

  const handleBook = (doctor) => {
    navigate("/appointment", {
      state: {
        doctor,
      },
    });
  };

  const visibleDoctors = showUnverified ? unverifiedDoctors : doctors;

  if (initialLoading) {
    return (
      <div className="page">
        <div className="loading-state">
          {showUnverified
            ? t("doctors.loadingUnverified")
            : t("doctors.loading")}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="page-title">
          {showUnverified
            ? t("doctors.unverifiedProfiles")
            : t("doctors.availableDoctors")}
        </h1>

        {user?.role === "admin" && (
          <button
            type="button"
            onClick={() => setShowUnverified((current) => !current)}
            className="btn btn-accent shrink-0"
          >
            {showUnverified
              ? t("doctors.showVerified")
              : t("doctors.reviewUnverified")}
          </button>
        )}
      </div>

      {/* Search & Filter */}
      <div className="card mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="doctors-search" className="field-label">
            {t("doctors.searchDoctor")}
          </label>
          <input
            id="doctors-search"
            type="text"
            placeholder={t("doctors.searchDoctor")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="doctors-city" className="field-label">
            {t("doctors.city")}
          </label>
          <input
            id="doctors-city"
            type="text"
            placeholder={t("doctors.city")}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="doctors-hospital" className="field-label">
            {t("doctors.hospital")}
          </label>
          <input
            id="doctors-hospital"
            type="text"
            placeholder={t("doctors.hospital")}
            value={hospital}
            onChange={(e) => setHospital(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="doctors-specialization" className="field-label">
            {t("doctors.specialization")}
          </label>
          <input
            id="doctors-specialization"
            type="text"
            placeholder={t("doctors.specialization")}
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="input"
          />
        </div>
      </div>

      {searching && (
        <p className="mt-4 text-sm font-medium text-green-700" role="status">
          🔍 {t("common.loading")}
        </p>
      )}

      {loadError && (
        <p className="mt-4 text-sm font-medium text-red-600" role="alert">
          {loadError}
        </p>
      )}

      {visibleDoctors.length === 0 && !searching ? (
        <div className="empty-state mt-8">
          <h2 className="empty-state-title">
            {showUnverified
              ? t("doctors.noUnverified")
              : t("doctors.noDoctors")}
          </h2>
          <p className="empty-state-text">
            {t("doctors.tryDifferent")}
          </p>
        </div>
      ) : visibleDoctors.length === 0 ? (
        <div className="loading-state mt-8" role="status">
          {t("common.loading")}
        </div>
      ) : (
        <div
          aria-busy={searching}
          className={`mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3 ${
            searching ? "opacity-60" : ""
          }`}
        >
          {visibleDoctors.map((doctor) => (
            <article
              key={doctor._id}
              onClick={() => navigate(`/doctor/${doctor._id}`)}
              className="card card-hover flex cursor-pointer flex-col"
            >
              <h2 className="text-xl font-bold text-gray-900">
                👨‍⚕️ {doctor.name}
              </h2>

              <div className="mt-3">
                <span
                  className={`badge ${
                    doctor.isVerified === true
                      ? "badge-green"
                      : "badge-amber"
                  }`}
                >
                  {doctor.isVerified === true
                    ? t("doctors.verified")
                    : t("doctors.unverified")}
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
                  🕒 <b>{t("doctors.availableTimeLabel")}</b>{" "}
                  {doctor.availableTime}
                </p>

                <p>
                  📍 <b>{t("doctors.locationLabel")}</b> {doctor.city},{" "}
                  {doctor.state}
                </p>
              </div>

              {!showUnverified && (
                <div className="mt-6 flex-1 content-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBook(doctor);
                    }}
                    className="btn btn-primary btn-block"
                  >
                    📅 {t("common.bookAppointment")}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Doctors;
