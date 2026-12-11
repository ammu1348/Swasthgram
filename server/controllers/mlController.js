const { callMlService } = require("../services/mlService");

function sendError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "ML request failed.",
  });
}

async function getSymptoms(req, res) {
  try {
    const data = await callMlService("/symptoms");
    return res.json({ success: true, ...data });
  } catch (error) {
    return sendError(res, error);
  }
}

async function predictSymptoms(req, res) {
  try {
    const symptoms = req.body?.symptoms;
    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one symptom.",
      });
    }
    if (symptoms.length > 30) {
      return res.status(400).json({
        success: false,
        message: "Please select at most 30 symptoms.",
      });
    }
    const data = await callMlService("/predict/symptoms", {
      method: "POST",
      body: { symptoms },
    });
    return res.json({ success: true, ...data });
  } catch (error) {
    return sendError(res, error);
  }
}

async function predictDiabetesRisk(req, res) {
  try {
    const {
      pregnancies,
      glucose,
      bloodPressure,
      skinThickness,
      insulin,
      bmi,
      diabetesPedigree,
      age,
    } = req.body || {};

    const required = { glucose, bloodPressure, bmi, age };
    for (const [field, value] of Object.entries(required)) {
      if (value === undefined || value === null || Number.isNaN(Number(value))) {
        return res.status(400).json({
          success: false,
          message: `${field} is required and must be a number.`,
        });
      }
    }

    const data = await callMlService("/predict/diabetes-risk", {
      method: "POST",
      body: {
        pregnancies: Number(pregnancies) || 0,
        glucose: Number(glucose),
        blood_pressure: Number(bloodPressure),
        skin_thickness:
          skinThickness === undefined || skinThickness === null
            ? null
            : Number(skinThickness),
        insulin:
          insulin === undefined || insulin === null ? null : Number(insulin),
        bmi: Number(bmi),
        diabetes_pedigree:
          diabetesPedigree === undefined || diabetesPedigree === null
            ? null
            : Number(diabetesPedigree),
        age: Number(age),
      },
    });
    return res.json({ success: true, ...data });
  } catch (error) {
    return sendError(res, error);
  }
}

module.exports = {
  getSymptoms,
  predictSymptoms,
  predictDiabetesRisk,
};
