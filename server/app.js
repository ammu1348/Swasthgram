const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load Environment Variables
dotenv.config();


// Database Connection
const connectDB = require("./config/db");


// ==========================
// Routes
// ==========================

const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const doctorApplicationRoutes = require("./routes/doctorApplicationRoutes");
const healthRoutes = require("./routes/healthRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const profileRoutes = require("./routes/profileRoutes");
const emergencyRoutes = require("./routes/emergencyRoutes");
const telemedicineRoutes = require("./routes/telemedicineRoutes");
const abdmGatewayRoutes = require("./routes/abdmGatewayRoutes");
const abdmM4Routes = require("./routes/abdmM4Routes");
const abdmRecordShareRoutes = require("./routes/abdmRecordShareRoutes");
const abdmRecordShareCallbackRoutes = require("./routes/abdmRecordShareCallbackRoutes");
const abdmHealthInformationTransferRoutes = require("./routes/abdmHealthInformationTransferRoutes");
const abdmScanPayRoutes = require("./routes/abdmScanPayRoutes");
const abdmScanPayCallbackRoutes = require("./routes/abdmScanPayCallbackRoutes");
const abdmScanRegisterRoutes = require("./routes/abdmScanRegisterRoutes");
const abdmScanRegisterCallbackRoutes = require("./routes/abdmScanRegisterCallbackRoutes");

const aiRoutes = require("./routes/aiRoutes");
const chatRoutes = require("./routes/chatRoutes");


// Dashboard Route ✅
const dashboardRoutes = require("./routes/dashboardRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");



// Connect Database
connectDB();



const app = express();



// ==========================
// Middleware
// ==========================

app.use(cors());

app.use(express.json());




// ==========================
// API Routes
// ==========================


app.use(
    "/api/auth",
    authRoutes
);


app.use(
    "/api/appointments",
    appointmentRoutes
);


app.use(
    "/api/doctors",
    doctorRoutes
);

app.use(
    "/api/doctor-applications",
    doctorApplicationRoutes
);


app.use(
    "/api/health",
    healthRoutes
);


app.use(
    "/api/medicines",
    medicineRoutes
);


app.use(
    "/api/profile",
    profileRoutes
);


app.use(
    "/api/emergency",
    emergencyRoutes
);


app.use(
    "/api/telemedicine",
    telemedicineRoutes
);// ==========================
app.use("/api/abdm/gateway", abdmGatewayRoutes);
app.use("/api/abdm/m4", abdmM4Routes);
app.use("/api/abdm/record-share", abdmRecordShareRoutes);
app.use("/api/abdm/scan-pay", abdmScanPayRoutes);
app.use("/api/v3/patient-record", abdmRecordShareCallbackRoutes);
app.use("/health-information", abdmHealthInformationTransferRoutes);
app.use("/v3/patient", abdmScanPayCallbackRoutes);
app.use("/api/abdm/scan-register", abdmScanRegisterRoutes);
app.use("/api/v3/hip/patient", abdmScanRegisterCallbackRoutes);
// AI CHATBOT ROUTE ✅
// ==========================

app.use(
    "/api/ai",
    aiRoutes
);


// ==========================
// AI CHAT HISTORY ROUTE ✅
// ==========================

app.use(
    "/api/chat",
    chatRoutes
);


// ==========================
// DASHBOARD ANALYTICS ROUTE ✅
// ==========================

app.use(
    "/api/dashboard",
    dashboardRoutes
);

app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);


// ==========================
// Home Route
// ==========================

app.get("/", (req, res) => {

    res.send("🚀 SwasthGram API Running");

});


// ==========================
// Health Check (for hosting monitors / Render)
// ==========================

app.get("/health", (req, res) => {

    res.status(200).json({ status: "ok" });

});




// ==========================
// 404 Route
// ==========================

app.use((req, res) => {


    res.status(404).json({

        success: false,

        message: "Route Not Found"

    });


});




// ==========================
// Start Server
// ==========================

const PORT = process.env.PORT || 5000;


app.listen(PORT, () => {

    console.log(
        `🚀 Server running on port ${PORT}`
    );

});
// auto-deploy test