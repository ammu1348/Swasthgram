import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";


function EditTelemedicine() {

  const { id } = useParams();
  const navigate = useNavigate();


  const [meeting, setMeeting] = useState({

    doctorName: "",
    doctorSpecialization: "",
    patientName: "",
    meetingLink: "",
    meetingDate: "",
    meetingTime: "",
    status: "Scheduled",

  });


  const [loading, setLoading] = useState(true);



  useEffect(() => {

    fetchMeeting();

  }, []);



  // ==========================
  // Fetch Meeting
  // ==========================

  const fetchMeeting = async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.get(
        `http://localhost:5000/api/telemedicine/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );


      const data = res.data.meeting;


      setMeeting({

        doctorName: data.doctorName || "",
        doctorSpecialization: data.doctorSpecialization || "",
        patientName: data.patientName || "",
        meetingLink: data.meetingLink || "",

        meetingDate: data.meetingDate
          ? data.meetingDate.split("T")[0]
          : "",

        meetingTime: data.meetingTime || "",

        status: data.status || "Scheduled",

      });


    } catch (error) {

      console.error(error);

      alert("Failed to load meeting");


    } finally {

      setLoading(false);

    }

  };




  const handleChange = (e) => {

    setMeeting({

      ...meeting,

      [e.target.name]: e.target.value,

    });

  };




  // ==========================
  // Update Meeting
  // ==========================

  const handleUpdate = async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.put(

        `http://localhost:5000/api/telemedicine/${id}`,

        meeting,

        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }

      );


      alert(res.data.message);


      navigate("/telemedicine");


    } catch (error) {

      console.error(error);


      alert(
        error.response?.data?.message ||
        "Update failed"
      );

    }

  };



  if (loading) {

    return (

      <div className="min-h-screen flex justify-center items-center bg-purple-50">

        <h2 className="text-3xl font-bold text-purple-700">
          Loading Meeting...
        </h2>

      </div>

    );

  }


  return (
        <div className="min-h-screen bg-purple-50 flex justify-center items-center py-10">

      <div className="bg-white shadow-xl rounded-xl p-8 w-full max-w-2xl">


        <h1 className="text-3xl font-bold text-center text-purple-700 mb-8">
          ✏️ Edit Telemedicine Meeting
        </h1>



        <input
          type="text"
          name="doctorName"
          placeholder="Doctor Name"
          value={meeting.doctorName}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <input
          type="text"
          name="doctorSpecialization"
          placeholder="Doctor Specialization"
          value={meeting.doctorSpecialization}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <input
          type="text"
          name="patientName"
          placeholder="Patient Name"
          value={meeting.patientName}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <input
          type="text"
          name="meetingLink"
          placeholder="Meeting Link"
          value={meeting.meetingLink}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <label className="block font-semibold mb-2">
          Meeting Date
        </label>


        <input
          type="date"
          name="meetingDate"
          value={meeting.meetingDate}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <label className="block font-semibold mb-2">
          Meeting Time
        </label>


        <input
          type="time"
          name="meetingTime"
          value={meeting.meetingTime}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-4"
        />



        <select
          name="status"
          value={meeting.status}
          onChange={handleChange}
          className="w-full border p-3 rounded-lg mb-6"
        >

          <option value="Scheduled">
            Scheduled
          </option>


          <option value="Completed">
            Completed
          </option>


          <option value="Cancelled">
            Cancelled
          </option>


        </select>




        <div className="flex gap-4">


          <button
            onClick={handleUpdate}
            className="flex-1 bg-purple-700 hover:bg-purple-800 text-white py-3 rounded-lg"
          >

            💾 Update Meeting

          </button>




          <button
            onClick={() => navigate("/telemedicine")}
            className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
          >

            Cancel

          </button>


        </div>


      </div>

    </div>
  );
}

export default EditTelemedicine;