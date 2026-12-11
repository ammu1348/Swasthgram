const express = require("express");
const dotenv = require("dotenv");
const { applySecurity } = require("./middleware/security");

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
const paymentRoutes = require("./routes/paymentRoutes");
const mlRoutes = require("./routes/mlRoutes");



// Connect Database
connectDB();



const app = express();



// ==========================
// Middleware
// ==========================

// Helmet headers, CORS allowlist and rate limiting
// (see middleware/security.js). CORS_ORIGIN env can override origins.
applySecurity(app);

// Razorpay webhook signatures are computed over the exact raw bytes.
// This parser must run before every JSON parser for this one path; the
// payment router itself is mounted with the other API routes below.
app.use(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "1mb" })
);

// ABDM server-to-server callbacks can carry large encrypted health-data
// bundles, so their paths get a bigger JSON limit. This parser runs
// first for those paths; the stricter global limit below then skips
// bodies that are already parsed.
app.use(
    [
        "/api/v3/patient-record",
        "/health-information",
        "/v3/patient",
        "/api/v3/hip/patient",
    ],
    express.json({ limit: "10mb" })
);

// Every other JSON payload in this API is small (AI chat messages are
// capped at 5000 characters), so 1mb is generous and blocks abuse.
// Health-record uploads are multipart and keep their own 10 MB limit.
app.use(express.json({ limit: "1mb" }));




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

app.use("/api/payments", paymentRoutes);

app.use("/api/ml", mlRoutes);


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
// JSON Body Errors (oversized / malformed payloads)
// ==========================

app.use((error, req, res, next) => {

    if (error?.type === "entity.too.large") {

        return res.status(413).json({

            success: false,

            message: "Request payload is too large."

        });

    }

    if (error?.type === "entity.parse.failed") {

        return res.status(400).json({

            success: false,

            message: "Request body must be valid JSON."

        });

    }

    return next(error);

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
