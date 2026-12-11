"""Endpoint tests for the Swasthgram ML service.

Run from ml-service/ after training:
    pip install -r requirements.txt pytest httpx
    python train.py
    pytest tests/ -v
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["symptom_model_loaded"] is True
    assert body["diabetes_model_loaded"] is True


def test_symptoms_list():
    res = client.get("/symptoms")
    assert res.status_code == 200
    body = res.json()
    assert body["count"] >= 100
    assert "itching" in body["symptoms"]


def test_predict_symptoms_top3_with_disclaimer():
    res = client.post(
        "/predict/symptoms",
        json={"symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["predictions"]) == 3
    assert body["predictions"][0]["condition"]
    assert 0 <= body["predictions"][0]["probability"] <= 1
    assert body["predictions"][0]["specialization"]
    assert "not a medical diagnosis" in body["disclaimer"]


def test_emergency_symptom_flagged():
    res = client.post(
        "/predict/symptoms",
        json={"symptoms": ["chest_pain", "breathlessness", "sweating"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["emergency_warning"]
    assert "chest_pain" in body["emergency_symptoms"]


def test_unknown_symptoms_rejected():
    res = client.post("/predict/symptoms", json={"symptoms": ["not_a_symptom"]})
    assert res.status_code == 400


def test_diabetes_risk():
    res = client.post(
        "/predict/diabetes-risk",
        json={
            "pregnancies": 2,
            "glucose": 160,
            "blood_pressure": 80,
            "bmi": 32.5,
            "age": 45,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert 0 <= body["risk_probability"] <= 1
    assert body["risk_level"] in {"low", "moderate", "high"}
    assert "not a medical diagnosis" in body["disclaimer"]


def test_diabetes_validation():
    res = client.post(
        "/predict/diabetes-risk",
        json={"glucose": -5, "blood_pressure": 80, "bmi": 25, "age": 30},
    )
    assert res.status_code == 422
