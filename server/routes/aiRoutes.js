const express = require("express");

const router = express.Router();


const {
  askAI
} = require("../controllers/aiController");


const protect = require("../middleware/authMiddleware");



// AI Chat Route (Protected)

router.post(
  "/chat",
  protect,
  askAI
);



module.exports = router;