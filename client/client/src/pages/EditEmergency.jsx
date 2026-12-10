import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";

function EditEmergency() {

  const { id } = useParams();
  const navigate = useNavigate();

  const [contact, setContact] = useState({
    serviceName: "",
    phoneNumber: "",
    address: "",
    city: "",
    state: "",
    type: "Hospital",
  });

  const [loading, setLoading] = useState(true);

  // ==========================
  // Fetch Emergency Contact
  // ==========================

  const fetchContact = useCallback(async () => {

    try {

      const res = await axios.get(
        `${API_BASE_URL}/api/emergency/${id}`
      );


      const data = res.data.emergency;


      setContact({
        serviceName: data.serviceName || "",
        phoneNumber: data.phoneNumber || "",
        address: data.address || "",
        city: data.city || "",
        state: data.state || "",
        type: data.type || "Hospital",
      });


    } catch (error) {

      console.error(error);

      alert("Failed to load emergency contact");

    } finally {

      setLoading(false);

    }

  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(fetchContact);
  }, [fetchContact]);


  const handleChange = (e) => {

    setContact({
      ...contact,
      [e.target.name]: e.target.value,
    });

  };


  // ==========================
  // Update Emergency Contact
  // ==========================

  const handleUpdate = async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.put(
        `${API_BASE_URL}/api/emergency/${id}`,
        contact,
        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }
      );


      alert(res.data.message);


      navigate("/emergency");


    } catch(error){

      console.error(error);


      alert(
        error.response?.data?.message ||
        "Update failed"
      );

    }

  };


  if(loading){

    return(
      <div className="page-narrow">
        <div className="loading-state">Loading...</div>
      </div>
    );

  }


  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center text-red-700">
          ✏️ Edit Emergency Contact
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleUpdate();
          }}
        >
          <div>
            <label className="field-label" htmlFor="serviceName">Service Name</label>
            <input
              id="serviceName"
              type="text"
              name="serviceName"
              placeholder="Service Name"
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
            <label className="field-label" htmlFor="address">Address</label>
            <textarea
              id="address"
              name="address"
              placeholder="Address"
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
              className="btn btn-danger flex-1"
            >
              💾 Update Contact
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

export default EditEmergency;
