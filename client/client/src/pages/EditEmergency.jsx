import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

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


  useEffect(() => {
    fetchContact();
  }, []);


  // ==========================
  // Fetch Emergency Contact
  // ==========================

  const fetchContact = async () => {

    try {

      const res = await axios.get(
        `http://localhost:5000/api/emergency/${id}`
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

  };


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
        `http://localhost:5000/api/emergency/${id}`,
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
      <div className="min-h-screen flex justify-center items-center bg-red-50">

        <h2 className="text-3xl font-bold text-red-700">
          Loading...
        </h2>

      </div>
    );

  }


  return (
        <div className="min-h-screen bg-red-50 flex justify-center items-center py-10">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">

        <h1 className="text-3xl font-bold text-center text-red-700 mb-8">
          ✏️ Edit Emergency Contact
        </h1>


        <input
          type="text"
          name="serviceName"
          placeholder="Service Name"
          value={contact.serviceName}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />


        <input
          type="text"
          name="phoneNumber"
          placeholder="Phone Number"
          value={contact.phoneNumber}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />


        <select
          name="type"
          value={contact.type}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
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


        <textarea
          name="address"
          placeholder="Address"
          rows="3"
          value={contact.address}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />


        <input
          type="text"
          name="city"
          placeholder="City"
          value={contact.city}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />


        <input
          type="text"
          name="state"
          placeholder="State"
          value={contact.state}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        />


        <div className="flex gap-4">

          <button
            onClick={handleUpdate}
            className="flex-1 bg-red-700 hover:bg-red-800 text-white py-3 rounded-lg"
          >
            💾 Update Contact
          </button>


          <button
            onClick={() => navigate("/emergency")}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

        </div>


      </div>

    </div>
  );
}

export default EditEmergency;