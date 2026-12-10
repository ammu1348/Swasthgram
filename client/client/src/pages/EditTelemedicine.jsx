import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config";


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



  // ==========================
  // Fetch Meeting
  // ==========================

  const fetchMeeting = useCallback(async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.get(
        `${API_BASE_URL}/api/telemedicine/${id}`,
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

  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(fetchMeeting);
  }, [fetchMeeting]);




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

        `${API_BASE_URL}/api/telemedicine/${id}`,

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

      <div className="page-narrow">
        <div className="loading-state">Loading Meeting...</div>
      </div>

    );

  }


  return (
    <div className="page-narrow">
      <div className="card">
        <h1 className="page-title text-center">
          ✏️ Edit Telemedicine Meeting
        </h1>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleUpdate();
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
              placeholder="Meeting Link"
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
              className="btn btn-primary flex-1"
            >
              💾 Update Meeting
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

export default EditTelemedicine;
