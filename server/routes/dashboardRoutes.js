const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");


const {
    getDashboardStats,
    getRecentActivity
} = require("../controllers/dashboardController");



// Dashboard Stats

router.get(
    "/stats",
    protect,
    getDashboardStats
);



// Recent Activity

router.get(
    "/activity",
    protect,
    getRecentActivity
);



module.exports = router;