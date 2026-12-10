import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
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

function EditDoctor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [doctor, setDoctor] = useState({
    name: "",
    hospital: "",
    specialization: "",
    qualifications: "",
    registrationNumber: "",
    registrationCouncil: "",
    experience: "",
    fee: "",
    availableDays: [],
    availableTime: "",
    city: "",
    state: "",
  });

  const [loading, setLoading] = useState(true);

  // ==========================
  // Fetch Doctor
  // ==========================
  const fetchDoctor = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        user?.role === "admin"
          ? `${API_BASE_URL}/api/doctors/admin/${id}`
          : `${API_BASE_URL}/api/doctors/manage/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setDoctor(res.data.doctor);

    } catch (error) {
      console.error(error);
      alert("Failed to load doctor");
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void Promise.resolve().then(fetchDoctor);
  }, [fetchDoctor]);

  // ==========================
  // Input Change
  // ==========================
  const handleChange = (e) => {
    setDoctor({
      ...doctor,
      [e.target.name]: e.target.value,
    });
  };

  // ==========================
  // Available Days
  // ==========================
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
        availableDays: [
          ...doctor.availableDays,
          day,
        ],
      });
    }
  };

  // ==========================
  // Update Doctor
  // ==========================
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `${API_BASE_URL}/api/doctors/${id}`,
        doctor,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate(
        user?.role === "doctor" ? "/my-doctor-profile" : `/doctor/${id}`
      );

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to update doctor"
      );
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading-state">Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          ✏️ Edit Doctor
        </h1>

        <div className="mt-8 space-y-5">
          <div>
            <label htmlFor="edit-name" className="field-label">
              Doctor Name
            </label>
            <input
              id="edit-name"
              type="text"
              name="name"
              placeholder="Doctor Name"
              value={doctor.name}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-hospital" className="field-label">
              Hospital Name
            </label>
            <input
              id="edit-hospital"
              type="text"
              name="hospital"
              placeholder="Hospital Name"
              value={doctor.hospital}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-specialization" className="field-label">
              Specialization
            </label>
            <input
              id="edit-specialization"
              type="text"
              name="specialization"
              placeholder="Specialization"
              value={doctor.specialization}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-qualifications" className="field-label">
              Qualifications
            </label>
            <input
              id="edit-qualifications"
              type="text"
              name="qualifications"
              placeholder="Qualifications"
              value={doctor.qualifications || ""}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-registration-number" className="field-label">
              Professional Registration Number
            </label>
            <input
              id="edit-registration-number"
              type="text"
              name="registrationNumber"
              placeholder="Professional Registration Number"
              value={doctor.registrationNumber || ""}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-registration-council" className="field-label">
              Registration Council
            </label>
            <input
              id="edit-registration-council"
              type="text"
              name="registrationCouncil"
              placeholder="Registration Council"
              value={doctor.registrationCouncil || ""}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-experience" className="field-label">
              Experience
            </label>
            <input
              id="edit-experience"
              type="number"
              name="experience"
              placeholder="Experience"
              value={doctor.experience}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-fee" className="field-label">
              Consultation Fee
            </label>
            <input
              id="edit-fee"
              type="number"
              name="fee"
              placeholder="Consultation Fee"
              value={doctor.fee}
              onChange={handleChange}
              className="input"
            />
          </div>

          {user?.role === "admin" && (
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
          )}

          {user?.role === "admin" && (
            <div>
              <label htmlFor="edit-available-time" className="field-label">
                Available Time
              </label>
              <input
                id="edit-available-time"
                type="text"
                name="availableTime"
                placeholder="Available Time"
                value={doctor.availableTime}
                onChange={handleChange}
                className="input"
              />
            </div>
          )}

          <div>
            <label htmlFor="edit-city" className="field-label">
              City
            </label>
            <input
              id="edit-city"
              type="text"
              name="city"
              placeholder="City"
              value={doctor.city}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="edit-state" className="field-label">
              State
            </label>
            <input
              id="edit-state"
              type="text"
              name="state"
              placeholder="State"
              value={doctor.state}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleUpdate}
              className="btn btn-primary flex-1"
            >
              💾 Save Changes
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  user?.role === "doctor" ? "/my-doctor-profile" : `/doctor/${id}`
                )
              }
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditDoctor;
