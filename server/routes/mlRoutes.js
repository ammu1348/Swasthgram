const express = require("express");
const router = express.Router();

const {
  getSymptoms,
  predictSymptoms,
  predictDiabetesRisk,
} = require("../controllers/mlController");

const authMiddleware = require("../middleware/authMiddleware");

// ML predictions go through the Node API so they share auth and the
// global rate limit. The Python service itself is not exposed to users.
router.get("/symptoms", authMiddleware, getSymptoms);
router.post("/predict/symptoms", authMiddleware, predictSymptoms);
router.post("/predict/diabetes-risk", authMiddleware, predictDiabetesRisk);

module.exports = router;
