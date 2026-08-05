const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load Environment Variables
dotenv.config();


// Database Connection
const connectDB = require("./config/db");


// Models
const User = require("./models/User");


// Routes
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const healthRoutes = require("./routes/healthRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const profileRoutes = require("./routes/profileRoutes");
const emergencyRoutes = require("./routes/emergencyRoutes");
const telemedicineRoutes = require("./routes/telemedicineRoutes");



// Connect Database
connectDB();



const app = express();



// Middleware
app.use(cors());

app.use(express.json());




// ==========================
// Routes
// ==========================

app.use("/api/auth", authRoutes);

app.use("/api/appointments", appointmentRoutes);

app.use("/api/doctors", doctorRoutes);

app.use("/api/health", healthRoutes);

app.use("/api/medicines", medicineRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/emergency", emergencyRoutes);

app.use("/api/telemedicine", telemedicineRoutes);




// ==========================
// Home Route
// ==========================

app.get("/", (req, res) => {

  res.send("🚀 SwasthGram API Running");

});





// ==========================
// Test User Route
// ==========================

app.get("/test-user", async (req, res) => {

  try {

    const users = await User.find();


    res.status(200).json({

      success: true,

      count: users.length,

      users,

    });


  } catch (error) {


    console.error(error);


    res.status(500).json({

      success: false,

      message: error.message,

    });


  }

});





// ==========================
// 404 Route
// ==========================

app.use((req, res) => {

  res.status(404).json({

    success: false,

    message: "Route Not Found",

  });

});





// ==========================
// Start Server
// ==========================

const PORT = process.env.PORT || 5000;


app.listen(PORT, () => {

  console.log(`🚀 Server running on port ${PORT}`);

});