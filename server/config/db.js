const mongoose = require("mongoose");
const dns = require("dns");

// Google DNS use karo
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
  try {
    console.log("Connecting to MongoDB...");
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error("❌ Full MongoDB Error:");
    console.error(err); // <-- poora error print hoga
    process.exit(1);
  }
};

module.exports = connectDB;