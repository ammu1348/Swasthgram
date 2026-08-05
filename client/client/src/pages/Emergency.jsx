import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Emergency() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContacts();
  }, []);

  // ==========================
  // Fetch Contacts
  // ==========================
  const fetchContacts = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/emergency"
      );

      setContacts(res.data.emergencies);

    } catch (error) {
      console.error(error);
      alert("Failed to load emergency contacts");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Delete Contact
  // ==========================
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Delete this emergency contact?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const res = await axios.delete(
        `http://localhost:5000/api/emergency/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(res.data.message);

      fetchContacts();

    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
        "Delete failed"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-red-50">
        <h2 className="text-3xl font-bold text-red-700">
          Loading Emergency Contacts...
        </h2>
      </div>
    );
  }

  return (
        <div className="min-h-screen bg-red-50 p-8">

      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-red-700">
          🚑 Emergency Services
        </h1>

        {user?.role === "admin" && (
          <button
            onClick={() => navigate("/add-emergency")}
            className="bg-red-700 hover:bg-red-800 text-white px-6 py-3 rounded-lg"
          >
            ➕ Add Contact
          </button>
        )}

      </div>

      {contacts.length === 0 ? (

        <div className="bg-white rounded-xl shadow-lg p-10 text-center">

          <h2 className="text-3xl font-bold text-gray-600">
            No Emergency Contacts Found
          </h2>

          <p className="text-gray-500 mt-3">
            Please add emergency contacts.
          </p>

        </div>

      ) : (

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

          {contacts.map((contact) => (

            <div
              key={contact._id}
              className="bg-white rounded-xl shadow-xl p-6 hover:shadow-2xl transition"
            >

              <h2 className="text-2xl font-bold text-red-700">
                🚨 {contact.serviceName}
              </h2>

              <p className="mt-3">
                <b>Type:</b> {contact.type}
              </p>

              <p>
                <b>Phone:</b> {contact.phoneNumber}
              </p>

              <p>
                <b>Address:</b> {contact.address}
              </p>

              <p>
                <b>Location:</b> {contact.city}, {contact.state}
              </p>

              <div className="flex gap-2 mt-6">

                <a
                  href={`tel:${contact.phoneNumber}`}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-center py-3 rounded-lg"
                >
                  📞 Call
                </a>

                {user?.role === "admin" && (
                  <>
                    <button
                      onClick={() =>
                        navigate(`/edit-emergency/${contact._id}`)
                      }
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 rounded-lg"
                    >
                      ✏️
                    </button>

                    <button
                      onClick={() => handleDelete(contact._id)}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 rounded-lg"
                    >
                      🗑️
                    </button>
                  </>
                )}

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default Emergency;