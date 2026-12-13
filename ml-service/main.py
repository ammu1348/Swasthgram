"""
Swasthgram ML service (FastAPI).

Endpoints:
  GET  /health              service + model status
  GET  /symptoms            list of known symptoms
  POST /predict/symptoms    top-3 possible conditions from symptoms
  POST /predict/diabetes-risk  diabetes risk estimate

This is an educational ML feature. It is NOT a medical diagnosis.
Every prediction response carries a disclaimer, and emergency symptoms
are flagged before any result is shown.
"""

import json
import os
import secrets
from pathlib import Path
from typing import List, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parent
MODELS = BASE / "models"

DISCLAIMER = (
    "This is an educational ML estimate based on public datasets, not a "
    "medical diagnosis. Please consult a qualified doctor for diagnosis "
    "and treatment."
)

# Symptoms that need emergency care first, whatever the model says.
EMERGENCY_SYMPTOMS = {
    "chest_pain",
    "breathlessness",
    "coma",
    "altered_sensorium",
    "slurred_speech",
    "weakness_of_one_body_side",
    "stomach_bleeding",
    "bloody_stool",
    "blood_in_sputum",
    "fast_heart_rate",
    "palpitations",
}

EMERGENCY_WARNING = (
    "Some selected symptoms can be signs of a medical emergency. "
    "Please go to the nearest emergency department or call an ambulance "
    "(108 / 112 in India) immediately instead of waiting."
)

# Condition -> suggested doctor specialization (curated mapping).
SPECIALIZATIONS = {
    "(vertigo) Paroymsal  Positional Vertigo": "ENT Specialist",
    "AIDS": "Infectious Disease Specialist",
    "Acne": "Dermatologist",
    "Alcoholic hepatitis": "Gastroenterologist",
    "Allergy": "Allergist / General Physician",
    "Arthritis": "Orthopedist / Rheumatologist",
    "Bronchial Asthma": "Pulmonologist",
    "Cervical spondylosis": "Orthopedist",
    "Chicken pox": "General Physician / Dermatologist",
    "Chronic cholestasis": "Gastroenterologist",
    "Common Cold": "General Physician",
    "Dengue": "General Physician",
    "Diabetes": "Diabetologist / Endocrinologist",
    "Dimorphic hemmorhoids(piles)": "General Surgeon",
    "Drug Reaction": "Dermatologist / General Physician",
    "Fungal infection": "Dermatologist",
    "GERD": "Gastroenterologist",
    "Gastroenteritis": "Gastroenterologist / General Physician",
    "Heart attack": "Cardiologist",
    "Hepatitis B": "Gastroenterologist / Hepatologist",
    "Hepatitis C": "Gastroenterologist / Hepatologist",
    "Hepatitis D": "Gastroenterologist / Hepatologist",
    "Hepatitis E": "Gastroenterologist / Hepatologist",
    "Hypertension": "Cardiologist / General Physician",
    "Hyperthyroidism": "Endocrinologist",
    "Hypoglycemia": "Diabetologist / Endocrinologist",
    "Hypothyroidism": "Endocrinologist",
    "Impetigo": "Dermatologist",
    "Jaundice": "Gastroenterologist",
    "Malaria": "General Physician",
    "Migraine": "Neurologist",
    "Osteoarthristis": "Orthopedist",
    "Paralysis (brain hemorrhage)": "Neurologist",
    "Peptic ulcer diseae": "Gastroenterologist",
    "Pneumonia": "Pulmonologist / General Physician",
    "Psoriasis": "Dermatologist",
    "Tuberculosis": "Pulmonologist",
    "Typhoid": "General Physician",
    "Urinary tract infection": "Urologist / General Physician",
    "Varicose veins": "Vascular Surgeon",
    "hepatitis A": "Gastroenterologist / Hepatologist",
}

# Conditions where seeing a doctor soon matters more than usual.
HIGH_URGENCY_CONDITIONS = {
    "Heart attack",
    "Paralysis (brain hemorrhage)",
    "Pneumonia",
    "Dengue",
    "Malaria",
    "Tuberculosis",
    "AIDS",
}

app = FastAPI(title="Swasthgram ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://swasthgram.vercel.app",
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Shared secret with the Node proxy. When ML_API_KEY is set, every route
# except /health requires the X-ML-API-Key header, so the public ML URL
# cannot be called directly bypassing the authenticated Node proxy.
ML_API_KEY = os.environ.get("ML_API_KEY", "")


@app.middleware("http")
async def require_api_key(request: Request, call_next):
    if ML_API_KEY and request.url.path != "/health":
        provided = request.headers.get("x-ml-api-key", "")
        if not secrets.compare_digest(provided, ML_API_KEY):
            return JSONResponse(status_code=401, content={"detail": "Invalid or missing ML API key."})
    return await call_next(request)


_symptom_model = None
_diabetes_model = None
_symptoms: List[str] = []
_metrics = {}


def load_models():
    global _symptom_model, _diabetes_model, _symptoms, _metrics
    symptom_path = MODELS / "symptom_model.joblib"
    diabetes_path = MODELS / "diabetes_model.joblib"
    symptoms_path = MODELS / "symptoms.json"
    metrics_path = MODELS / "metrics.json"
    if symptom_path.exists() and symptoms_path.exists():
        _symptom_model = joblib.load(symptom_path)
        _symptoms = json.loads(symptoms_path.read_text())
    if diabetes_path.exists():
        _diabetes_model = joblib.load(diabetes_path)
    if metrics_path.exists():
        _metrics = json.loads(metrics_path.read_text())


load_models()


class SymptomRequest(BaseModel):
    symptoms: List[str] = Field(..., min_length=1, max_length=30)


class DiabetesRiskRequest(BaseModel):
    pregnancies: int = Field(0, ge=0, le=20)
    glucose: float = Field(..., gt=0, le=400)
    blood_pressure: float = Field(..., gt=0, le=200)
    skin_thickness: Optional[float] = Field(None, ge=0, le=100)
    insulin: Optional[float] = Field(None, ge=0, le=900)
    bmi: float = Field(..., gt=0, le=80)
    diabetes_pedigree: Optional[float] = Field(None, ge=0, le=3)
    age: int = Field(..., ge=1, le=120)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "symptom_model_loaded": _symptom_model is not None,
        "diabetes_model_loaded": _diabetes_model is not None,
        "metrics": _metrics,
    }


@app.get("/symptoms")
def symptoms():
    if not _symptoms:
        raise HTTPException(status_code=503, detail="ML model is not trained yet. Run train.py.")
    return {"symptoms": _symptoms, "count": len(_symptoms)}


@app.post("/predict/symptoms")
def predict_symptoms(payload: SymptomRequest):
    if _symptom_model is None:
        raise HTTPException(status_code=503, detail="ML model is not trained yet. Run train.py.")

    selected = [s.strip() for s in payload.symptoms if s and s.strip()]
    unknown = [s for s in selected if s not in _symptoms]
    known = [s for s in selected if s in _symptoms]
    if not known:
        raise HTTPException(
            status_code=400,
            detail="None of the selected symptoms are recognised.",
        )

    vector = np.zeros((1, len(_symptoms)), dtype=int)
    for symptom in known:
        vector[0, _symptoms.index(symptom)] = 1

    probabilities = _symptom_model.predict_proba(vector)[0]
    classes = list(_symptom_model.classes_)
    top_idx = np.argsort(probabilities)[::-1][:3]

    emergency = sorted(set(known) & EMERGENCY_SYMPTOMS)
    predictions = []
    for idx in top_idx:
        condition = str(classes[idx]).strip()
        urgency = "high" if condition in HIGH_URGENCY_CONDITIONS or emergency else "routine"
        predictions.append(
            {
                "condition": condition,
                "probability": round(float(probabilities[idx]), 4),
                "specialization": SPECIALIZATIONS.get(condition, "General Physician"),
                "urgency": urgency,
            }
        )

    return {
        "predictions": predictions,
        "selected_symptoms": known,
        "unknown_symptoms": unknown,
        "emergency_warning": EMERGENCY_WARNING if emergency else None,
        "emergency_symptoms": emergency,
        "disclaimer": DISCLAIMER,
    }


@app.post("/predict/diabetes-risk")
def predict_diabetes_risk(payload: DiabetesRiskRequest):
    if _diabetes_model is None:
        raise HTTPException(status_code=503, detail="ML model is not trained yet. Run train.py.")

    features = np.array(
        [[
            payload.pregnancies,
            payload.glucose,
            payload.blood_pressure,
            payload.skin_thickness if payload.skin_thickness is not None else np.nan,
            payload.insulin if payload.insulin is not None else np.nan,
            payload.bmi,
            payload.diabetes_pedigree if payload.diabetes_pedigree is not None else np.nan,
            payload.age,
        ]],
        dtype=float,
    )
    probability = float(_diabetes_model.predict_proba(features)[0][1])
    if probability < 0.3:
        level = "low"
        advice = "Risk looks low. Keep a healthy lifestyle and regular checkups."
    elif probability < 0.6:
        level = "moderate"
        advice = "Risk looks moderate. Please discuss a diabetes screening test with a doctor."
    else:
        level = "high"
        advice = "Risk looks high. Please consult a doctor soon for proper diabetes testing."

    return {
        "risk_probability": round(probability, 4),
        "risk_level": level,
        "advice": advice,
        "disclaimer": DISCLAIMER,
    }
