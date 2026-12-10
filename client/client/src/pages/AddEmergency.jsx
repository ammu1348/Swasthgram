import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

function AddEmergency() {
  const navigate = useNavigate();

  const [contact, setContact] = useState({
    serviceName: "",
    phoneNumber: "",
    address: "",
    city: "",
    state: "",
    type: "Hospital",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setContact({
      ...contact,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await axios.post(
        API_BASE_URL + "/api/emergency/add",
        contact,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      navigate("/emergency");

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Failed to add emergency contact"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center text-red-700">
          🚑 Add Emergency Contact
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          <div>
            <label className="field-label" htmlFor="serviceName">Service Name</label>
            <input
              id="serviceName"
              type="text"
              name="serviceName"
              placeholder="Service Name (e.g. Apollo Hospital)"
              value={contact.serviceName}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="phoneNumber">Phone Number</label>
            <input
              id="phoneNumber"
              type="text"
              name="phoneNumber"
              placeholder="Phone Number"
              value={contact.phoneNumber}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="type">Type</label>
            <select
              id="type"
              name="type"
              value={contact.type}
              onChange={handleChange}
              className="input"
            >
              <option value="Ambulance">
                🚑 Ambulance
              </option>
              <option value="Police">
                👮 Police
              </option>
              <option value="Fire Brigade">
                🚒 Fire Brigade
              </option>
              <option value="Blood Bank">
                🩸 Blood Bank
              </option>
              <option value="Hospital">
                🏥 Hospital
              </option>
              <option value="Other">
                Other
              </option>
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="address">Full Address</label>
            <textarea
              id="address"
              name="address"
              placeholder="Full Address"
              rows="3"
              value={contact.address}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="city">City</label>
            <input
              id="city"
              type="text"
              name="city"
              placeholder="City"
              value={contact.city}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="state">State</label>
            <input
              id="state"
              type="text"
              name="state"
              placeholder="State"
              value={contact.state}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-danger flex-1"
            >
              {loading
                ? "Saving..."
                : "💾 Save Contact"
              }
            </button>

            <button
              type="button"
              onClick={() => navigate("/emergency")}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddEmergency;
