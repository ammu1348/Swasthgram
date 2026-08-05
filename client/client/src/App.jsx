import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import Appointment from "./pages/Appointment";
import MyAppointments from "./pages/MyAppointments";

import Doctors from "./pages/Doctors";
import DoctorProfile from "./pages/DoctorProfile";
import AddDoctor from "./pages/AddDoctor";
import EditDoctor from "./pages/EditDoctor";

import HealthRecords from "./pages/HealthRecords";
import AddHealthRecord from "./pages/AddHealthRecord";
import EditHealthRecord from "./pages/EditHealthRecord";

import Medicines from "./pages/Medicines";
import AddMedicine from "./pages/AddMedicine";
import EditMedicine from "./pages/EditMedicine";

import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";

import Emergency from "./pages/Emergency";
import AddEmergency from "./pages/AddEmergency";
import EditEmergency from "./pages/EditEmergency";

import Telemedicine from "./pages/Telemedicine";
import AddTelemedicine from "./pages/AddTelemedicine";
import EditTelemedicine from "./pages/EditTelemedicine";

import ProtectedRoute from "./components/ProtectedRoute";


function App() {

  return (

    <Routes>


      {/* ================= PUBLIC ROUTES ================= */}

      <Route path="/" element={<Home />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />




      {/* ================= DASHBOARD ================= */}

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />




      {/* ================= APPOINTMENTS ================= */}

      <Route
        path="/appointment"
        element={
          <ProtectedRoute>
            <Appointment />
          </ProtectedRoute>
        }
      />


      <Route
        path="/my-appointments"
        element={
          <ProtectedRoute>
            <MyAppointments />
          </ProtectedRoute>
        }
      />




      {/* ================= DOCTORS ================= */}

      <Route
        path="/doctors"
        element={
          <ProtectedRoute>
            <Doctors />
          </ProtectedRoute>
        }
      />


      <Route
        path="/doctor/:id"
        element={
          <ProtectedRoute>
            <DoctorProfile />
          </ProtectedRoute>
        }
      />


      <Route
        path="/add-doctor"
        element={
          <ProtectedRoute>
            <AddDoctor />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-doctor/:id"
        element={
          <ProtectedRoute>
            <EditDoctor />
          </ProtectedRoute>
        }
      />




      {/* ================= HEALTH RECORDS ================= */}

      <Route
        path="/health-records"
        element={
          <ProtectedRoute>
            <HealthRecords />
          </ProtectedRoute>
        }
      />


      <Route
        path="/add-health-record"
        element={
          <ProtectedRoute>
            <AddHealthRecord />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-health-record/:id"
        element={
          <ProtectedRoute>
            <EditHealthRecord />
          </ProtectedRoute>
        }
      />





      {/* ================= MEDICINES ================= */}

      <Route
        path="/medicines"
        element={
          <ProtectedRoute>
            <Medicines />
          </ProtectedRoute>
        }
      />


      <Route
        path="/add-medicine"
        element={
          <ProtectedRoute>
            <AddMedicine />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-medicine/:id"
        element={
          <ProtectedRoute>
            <EditMedicine />
          </ProtectedRoute>
        }
      />





      {/* ================= PROFILE ================= */}

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-profile"
        element={
          <ProtectedRoute>
            <EditProfile />
          </ProtectedRoute>
        }
      />





      {/* ================= EMERGENCY ================= */}

      <Route
        path="/emergency"
        element={
          <ProtectedRoute>
            <Emergency />
          </ProtectedRoute>
        }
      />


      <Route
        path="/add-emergency"
        element={
          <ProtectedRoute>
            <AddEmergency />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-emergency/:id"
        element={
          <ProtectedRoute>
            <EditEmergency />
          </ProtectedRoute>
        }
      />





      {/* ================= TELEMEDICINE ================= */}

      <Route
        path="/telemedicine"
        element={
          <ProtectedRoute>
            <Telemedicine />
          </ProtectedRoute>
        }
      />


      <Route
        path="/add-telemedicine"
        element={
          <ProtectedRoute>
            <AddTelemedicine />
          </ProtectedRoute>
        }
      />


      <Route
        path="/edit-telemedicine/:id"
        element={
          <ProtectedRoute>
            <EditTelemedicine />
          </ProtectedRoute>
        }
      />


    </Routes>

  );

}


export default App;