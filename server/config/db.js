const mongoose = require("mongoose");
const dns = require("dns");

// Force Node.js to use your current DNS server
dns.setServers(["10.92.25.68"]);

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (err) {
        console.error("❌ MongoDB Error:", err.message);
        process.exit(1);
    }
};

module.exports = connectDB;