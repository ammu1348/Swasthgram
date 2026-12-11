import NearbyHealthcareMap from "./components/NearbyHealthcareMap";
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";

import Appointment from "./pages/Appointment";
import MyAppointments from "./pages/MyAppointments";
import Notifications from "./pages/Notifications";
import Receipt from "./pages/Receipt";
import SymptomChecker from "./pages/SymptomChecker";

import Doctors from "./pages/Doctors";
import DoctorProfile from "./pages/DoctorProfile";
import DoctorSchedule from "./pages/DoctorSchedule";
import DoctorAvailability from "./pages/DoctorAvailability";
import AddDoctor from "./pages/AddDoctor";
import EditDoctor from "./pages/EditDoctor";

import HealthRecords from "./pages/HealthRecords";
import AddHealthRecord from "./pages/AddHealthRecord";
import EditHealthRecord from "./pages/EditHealthRecord";

import Medicines from "./pages/Medicines";
import AddMedicine from "./pages/AddMedicine";
import EditMedicine from "./pages/EditMedicine";
import CreatePrescription from "./pages/CreatePrescription";

import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";

import Emergency from "./pages/Emergency";
import AddEmergency from "./pages/AddEmergency";
import EditEmergency from "./pages/EditEmergency";

import Telemedicine from "./pages/Telemedicine";
import AddTelemedicine from "./pages/AddTelemedicine";
import EditTelemedicine from "./pages/EditTelemedicine";

import AIChatbot from "./pages/AIChatbot";
import AIHistory from "./pages/AIHistory";
import AbdmScanPay from "./pages/AbdmScanPay";
import AbdmScanRegister from "./pages/AbdmScanRegister";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./components/AdminLayout";
import AdminSection from "./pages/AdminSection";


function App() {

  return (

    <Routes>


      {/* ================= PUBLIC ROUTES ================= */}

      <Route 
        path="/" 
        element={<Home />} 
      />

      <Route 
        path="/login" 
        element={<Login />} 
      />

      <Route 
        path="/register" 
        element={<Register />} 
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />




      {/* ================= DASHBOARD ================= */}

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminSection section="dashboard" />} />
        <Route path="patients" element={<AdminSection section="patients" />} />
        <Route path="doctors" element={<AdminSection section="doctors" />} />
        <Route
          path="applications"
          element={<AdminSection section="applications" />}
        />
        <Route
          path="appointments"
          element={<AdminSection section="appointments" />}
        />
        <Route
          path="emergencies"
          element={<AdminSection section="emergencies" />}
        />
        <Route
          path="telemedicine"
          element={<AdminSection section="telemedicine" />}
        />
        <Route
          path="medicines"
          element={<AdminSection section="medicines" />}
        />
        <Route path="abdm" element={<AdminSection section="abdm" />} />
        <Route path="activity" element={<AdminSection section="activity" />} />
      </Route>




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

      <Route
        path="/receipt/:appointmentId"
        element={
          <ProtectedRoute>
            <Receipt />
          </ProtectedRoute>
        }
      />

      {/* ================= NOTIFICATIONS ================= */}

      <Route
        path="/symptom-checker"
        element={
          <ProtectedRoute>
            <SymptomChecker />
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Notifications />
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
        path="/doctor/:id/schedule"
        element={
          <ProtectedRoute>
            <DoctorSchedule />
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/:id/availability"
        element={
          <ProtectedRoute>
            <DoctorAvailability />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-doctor-profile"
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
        path="/prescriptions/new"
        element={
          <ProtectedRoute>
            <CreatePrescription />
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





      {/* ================= AI CHATBOT ================= */}

      <Route
        path="/ai-chatbot"
        element={
          <ProtectedRoute>
            <AIChatbot />
          </ProtectedRoute>
        }
      />
      <Route
 path="/ai-history"
 element={
   <ProtectedRoute>
      <AIHistory />
   </ProtectedRoute>
 }
/><Route
        path="/abdm/scan-pay"
        element={
          <ProtectedRoute>
            <AbdmScanPay />
          </ProtectedRoute>
        }
      />
      <Route
        path="/abdm/scan-register"
        element={
          <ProtectedRoute>
            <AbdmScanRegister />
          </ProtectedRoute>
        }
      />
      <Route
  path="/nearby-healthcare"
  element={
    <ProtectedRoute>
      <NearbyHealthcareMap />
    </ProtectedRoute>
  }
/>

    </Routes>

  );

}


export default App;