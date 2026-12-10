import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";


function AddTelemedicine() {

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


  const [loading, setLoading] = useState(false);



  const handleChange = (e) => {

    setMeeting({

      ...meeting,

      [e.target.name]: e.target.value,

    });

  };



  // ==========================
  // Add Meeting
  // ==========================

  const handleSubmit = async () => {


    try {


      setLoading(true);


      const token =
        localStorage.getItem("token");



      const res = await axios.post(

        API_BASE_URL + "/api/telemedicine/add",

        meeting,

        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }

      );



      alert(res.data.message);



      navigate("/telemedicine");



    } catch(error){


      console.error(error);



      alert(
        error.response?.data?.message ||
        "Failed to create meeting"
      );



    } finally {


      setLoading(false);


    }


  };



  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          📹 Add Telemedicine Meeting
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          <div>
            <label className="field-label" htmlFor="doctorName">Doctor Name</label>
            <input
              id="doctorName"
              type="text"
              name="doctorName"
              placeholder="Doctor Name"
              value={meeting.doctorName}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="doctorSpecialization">Doctor Specialization</label>
            <input
              id="doctorSpecialization"
              type="text"
              name="doctorSpecialization"
              placeholder="Doctor Specialization"
              value={meeting.doctorSpecialization}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="patientName">Patient Name</label>
            <input
              id="patientName"
              type="text"
              name="patientName"
              placeholder="Patient Name"
              value={meeting.patientName}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="meetingLink">Meeting Link</label>
            <input
              id="meetingLink"
              type="text"
              name="meetingLink"
              placeholder="Meeting Link (Google Meet / Jitsi)"
              value={meeting.meetingLink}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="meetingDate">Meeting Date</label>
            <input
              id="meetingDate"
              type="date"
              name="meetingDate"
              value={meeting.meetingDate}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="meetingTime">Meeting Time</label>
            <input
              id="meetingTime"
              type="time"
              name="meetingTime"
              value={meeting.meetingTime}
              onChange={handleChange}
              className="input"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={meeting.status}
              onChange={handleChange}
              className="input"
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
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary flex-1"
            >
              {loading
                ? "Creating..."
                : "💾 Create Meeting"
              }
            </button>

            <button
              type="button"
              onClick={() => navigate("/telemedicine")}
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

export default AddTelemedicine;
