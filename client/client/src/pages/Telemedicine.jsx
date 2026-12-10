import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { API_BASE_URL } from "../config";

const statusBadgeClasses = {
  Scheduled: "badge-blue",
  Completed: "badge-green",
  Cancelled: "badge-red",
};

function Telemedicine() {

  const navigate = useNavigate();
  const { t } = useTranslation();

  const user = JSON.parse(localStorage.getItem("user"));

  const [meetings, setMeetings] = useState([]);

  const [loading, setLoading] = useState(true);
  // ==========================
  // Fetch Meetings
  // ==========================

  const fetchMeetings = useCallback(async () => {

    try {

      const token = localStorage.getItem("token");


      const res = await axios.get(
        API_BASE_URL + "/api/telemedicine",
        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }
      );


      setMeetings(res.data.meetings);


    } catch(error){

      console.error(error);

      alert(t("telemedicine.loadFailed"));


    } finally {

      setLoading(false);

    }

  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(fetchMeetings);
  }, [fetchMeetings]);





  // ==========================
  // Delete Meeting
  // ==========================

  const handleDelete = async(id)=>{


    const confirmDelete =
      window.confirm(
        t("telemedicine.confirmDelete")
      );


    if(!confirmDelete)
      return;



    try{


      const token =
        localStorage.getItem("token");



      const res = await axios.delete(

        `${API_BASE_URL}/api/telemedicine/${id}`,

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
        t("telemedicine.deleteFailed")
      );


    }


  };





  if(loading){

    return (

      <div className="page">
        <div className="loading-state">{t("telemedicine.loading")}</div>
      </div>

    );

  }



  return (
    <div className="page">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="btn btn-ghost mb-4"
      >
        ← {t("common.back")} · {t("common.dashboard")}
      </button>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">
          {t("telemedicine.title")}
        </h1>

        {user?.role === "admin" && (
          <button
            type="button"
            onClick={() => navigate("/add-telemedicine")}
            className="btn btn-primary"
          >
            ＋ {t("telemedicine.addMeeting")}
          </button>
        )}
      </div>

      {meetings.length === 0 ? (

        <div className="empty-state">
          <p className="text-5xl" aria-hidden="true">📹</p>

          <h2 className="empty-state-title mt-4">
            {t("telemedicine.noMeetings")}
          </h2>

          <p className="empty-state-text">
            {t("telemedicine.noMeetingsHint")}
          </p>
        </div>

      ) : (


        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">


          {meetings.map((meeting) => (

            <article
              key={meeting._id}
              className="card card-hover"
            >


              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold break-words text-gray-900">
                  👨‍⚕️ {meeting.doctorName}
                </h2>
                <span className={`badge shrink-0 ${statusBadgeClasses[meeting.status] || "badge-gray"}`}>
                  {meeting.status}
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-base text-gray-700">
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("telemedicine.specialization")}:</dt>
                  <dd className="break-words">{meeting.doctorSpecialization}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("telemedicine.patient")}:</dt>
                  <dd className="break-words">{meeting.patientName}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("telemedicine.date")}:</dt>
                  <dd>
                    {new Date(
                      meeting.meetingDate
                    ).toLocaleDateString("en-IN")}
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 font-semibold text-gray-900">{t("telemedicine.time")}:</dt>
                  <dd>{meeting.meetingTime}</dd>
                </div>
              </dl>

              <div className="mt-6">
                <a
                  href={meeting.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-block"
                >
                  📹 {t("telemedicine.joinMeeting")}
                </a>
              </div>

              {user?.role === "admin" && (

                <div className="mt-3 flex gap-2">


                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/edit-telemedicine/${meeting._id}`
                      )
                    }
                    className="btn btn-secondary btn-sm flex-1"
                  >
                    ✏️ {t("telemedicine.edit")}
                  </button>



                  <button
                    type="button"
                    onClick={() =>
                      handleDelete(meeting._id)
                    }
                    className="btn btn-danger-outline btn-sm flex-1"
                  >
                    🗑️ {t("telemedicine.delete")}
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

export default Telemedicine;
