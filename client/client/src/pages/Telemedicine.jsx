import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";


function Telemedicine() {

  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [meetings, setMeetings] = useState([]);

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    fetchMeetings();

  }, []);




  // ==========================
  // Fetch Meetings
  // ==========================

  const fetchMeetings = async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.get(
        "http://localhost:5000/api/telemedicine",
        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }
      );


      setMeetings(res.data.meetings);


    } catch(error){

      console.error(error);

      alert("Failed to load meetings");


    } finally {

      setLoading(false);

    }

  };





  // ==========================
  // Delete Meeting
  // ==========================

  const handleDelete = async(id)=>{


    const confirmDelete =
      window.confirm(
        "Delete this meeting?"
      );


    if(!confirmDelete)
      return;



    try{


      const token =
        localStorage.getItem("token");



      const res = await axios.delete(

        `http://localhost:5000/api/telemedicine/${id}`,

        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }

      );



      alert(res.data.message);



      fetchMeetings();



    }catch(error){


      console.error(error);


      alert(
        error.response?.data?.message ||
        "Delete failed"
      );


    }


  };





  if(loading){

    return (

      <div className="min-h-screen flex justify-center items-center bg-purple-50">

        <h2 className="text-3xl font-bold text-purple-700">
          Loading Telemedicine...
        </h2>

      </div>

    );

  }



  return (
        <div className="min-h-screen bg-purple-50 p-8">

      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-purple-700">
          📹 Telemedicine Consultation
        </h1>


        {user?.role === "admin" && (
          <button
            onClick={() => navigate("/add-telemedicine")}
            className="bg-purple-700 hover:bg-purple-800 text-white px-6 py-3 rounded-lg"
          >
            ➕ Add Meeting
          </button>
        )}

      </div>



      {meetings.length === 0 ? (

        <div className="bg-white rounded-xl shadow-lg p-10 text-center">

          <h2 className="text-3xl font-bold text-gray-600">
            No Online Consultation Found
          </h2>

          <p className="text-gray-500 mt-3">
            No telemedicine meetings available.
          </p>

        </div>

      ) : (


        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">


          {meetings.map((meeting) => (

            <div
              key={meeting._id}
              className="bg-white rounded-xl shadow-xl p-6 hover:shadow-2xl transition"
            >


              <h2 className="text-2xl font-bold text-purple-700">
                👨‍⚕️ {meeting.doctorName}
              </h2>


              <p className="mt-3">
                <b>Specialization:</b>{" "}
                {meeting.doctorSpecialization}
              </p>


              <p>
                <b>Patient:</b>{" "}
                {meeting.patientName}
              </p>


              <p>
                <b>Date:</b>{" "}
                {new Date(
                  meeting.meetingDate
                ).toLocaleDateString("en-IN")}
              </p>


              <p>
                <b>Time:</b>{" "}
                {meeting.meetingTime}
              </p>


              <p>
                <b>Status:</b>{" "}
                {meeting.status}
              </p>



              <div className="flex gap-2 mt-6">


                <a
                  href={meeting.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-center py-3 rounded-lg"
                >
                  🔗 Join Meeting
                </a>


              </div>



              {user?.role === "admin" && (

                <div className="flex gap-2 mt-3">


                  <button
                    onClick={() =>
                      navigate(
                        `/edit-telemedicine/${meeting._id}`
                      )
                    }
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg"
                  >
                    ✏️ Edit
                  </button>



                  <button
                    onClick={() =>
                      handleDelete(meeting._id)
                    }
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg"
                  >
                    🗑️ Delete
                  </button>


                </div>

              )}


            </div>

          ))}


        </div>

      )}


    </div>
  );
}

export default Telemedicine;