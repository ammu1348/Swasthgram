import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { API_BASE_URL } from "../config";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function AddDoctor() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [doctor, setDoctor] = useState({
    name: "",
    hospital: "",
    specialization: "",
    experience: "",
    fee: "",
    availableDays: [],
    availableTime: "",
    city: "",
    state: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setDoctor({
      ...doctor,
      [e.target.name]: e.target.value,
    });
  };

  const handleDayChange = (day) => {
    if (doctor.availableDays.includes(day)) {
      setDoctor({
        ...doctor,
        availableDays: doctor.availableDays.filter(
          (d) => d !== day
        ),
      });
    } else {
      setDoctor({
        ...doctor,
        availableDays: [...doctor.availableDays, day],
      });
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.post(
        API_BASE_URL + "/api/doctors/add",
        doctor,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      setDoctor({
        name: "",
        hospital: "",
        specialization: "",
        experience: "",
        fee: "",
        availableDays: [],
        availableTime: "",
        city: "",
        state: "",
      });

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to add doctor"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow">
      <button
        type="button"
        onClick={() => navigate("/doctors")}
        className="btn btn-ghost mb-4"
      >
        ← {t("appointment.viewDoctors")}
      </button>

      <div className="card">
        <h1 className="page-title text-center">
          👨‍⚕️ Add Doctor
        </h1>

        <div className="mt-8 space-y-5">
          <div>
            <label htmlFor="add-name" className="field-label">
              Doctor Name
            </label>
            <input
              id="add-name"
              type="text"
              name="name"
              placeholder="Doctor Name"
              value={doctor.name}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-hospital" className="field-label">
              Hospital Name
            </label>
            <input
              id="add-hospital"
              type="text"
              name="hospital"
              placeholder="Hospital Name"
              value={doctor.hospital}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-specialization" className="field-label">
              Specialization
            </label>
            <input
              id="add-specialization"
              type="text"
              name="specialization"
              placeholder="Specialization"
              value={doctor.specialization}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-experience" className="field-label">
              Experience (Years)
            </label>
            <input
              id="add-experience"
              type="number"
              name="experience"
              placeholder="Experience (Years)"
              value={doctor.experience}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-fee" className="field-label">
              Consultation Fee (₹)
            </label>
            <input
              id="add-fee"
              type="number"
              name="fee"
              placeholder="Consultation Fee (₹)"
              value={doctor.fee}
              onChange={handleChange}
              className="input"
            />
          </div>

          <fieldset>
            <legend className="field-label">
              Available Days
            </legend>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {DAYS.map((day) => (
                <label
                  key={day}
                  className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-base text-gray-700"
                >
                  <input
                    type="checkbox"
                    checked={doctor.availableDays.includes(day)}
                    onChange={() => handleDayChange(day)}
                    className="h-5 w-5 shrink-0 accent-green-700"
                  />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="add-available-time" className="field-label">
              Available Time
            </label>
            <input
              id="add-available-time"
              type="text"
              name="availableTime"
              placeholder="Available Time (09:00 AM - 05:00 PM)"
              value={doctor.availableTime}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-city" className="field-label">
              City
            </label>
            <input
              id="add-city"
              type="text"
              name="city"
              placeholder="City"
              value={doctor.city}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="add-state" className="field-label">
              State
            </label>
            <input
              id="add-state"
              type="text"
              name="state"
              placeholder="State"
              value={doctor.state}
              onChange={handleChange}
              className="input"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="btn btn-primary btn-block"
          >
            {loading ? "Adding Doctor..." : "➕ Add Doctor"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddDoctor;
