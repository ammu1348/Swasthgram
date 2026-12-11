"""
Train Swasthgram ML models on real public datasets.

1. Symptom -> condition model
   Dataset: "Disease Symptom Prediction" (132 symptoms, 41 conditions),
   originally compiled from Columbia University Disease-Symptom Knowledge
   Base; widely mirrored on GitHub/Kaggle. Local copy:
   data/symptom_training.csv (4920 rows).
   IMPORTANT honesty note: most rows are exact duplicates (only ~304
   unique symptom patterns). We de-duplicate BEFORE splitting so the
   reported accuracy is not inflated by duplicate leakage.

2. Diabetes risk model
   Dataset: Pima Indians Diabetes (UCI Machine Learning Repository,
   originally National Institute of Diabetes and Digestive and Kidney
   Diseases). Local copy: data/pima_diabetes.csv (768 rows, no header).
   Zero values in glucose/BP/skin/insulin/BMI are physiologically
   impossible and treated as missing (median imputation).

Run:  pip install -r requirements.txt && python train.py
Outputs in models/: symptom_model.joblib, diabetes_model.joblib,
symptoms.json, metrics.json
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
MODELS = BASE / "models"
SEED = 42


def clean_symptom_name(name: str) -> str:
    return (
        name.strip()
        .replace(" ", "_")
        .replace("__", "_")
    )


def load_symptom_data():
    df = pd.read_csv(DATA / "symptom_training.csv")
    df.columns = [clean_symptom_name(c) for c in df.columns]
    # The raw file contains a duplicated "fluid_overload" column which
    # pandas renames to fluid_overload.1 -- merge it back (max = present).
    if "fluid_overload.1" in df.columns:
        df["fluid_overload"] = df[["fluid_overload", "fluid_overload.1"]].max(axis=1)
        df = df.drop(columns=["fluid_overload.1"])
    df["prognosis"] = df["prognosis"].str.strip()
    symptoms = [c for c in df.columns if c != "prognosis"]
    raw_rows = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    return df, symptoms, raw_rows


def train_symptom_model():
    df, symptoms, raw_rows = load_symptom_data()
    X = df[symptoms].astype(int)
    y = df["prognosis"]
    print(f"Symptom data: {raw_rows} raw rows, {len(df)} unique rows, "
          f"{len(symptoms)} symptoms, {y.nunique()} conditions")

    candidates = {
        "random_forest": RandomForestClassifier(
            n_estimators=300, random_state=SEED, n_jobs=-1
        ),
        "logistic_regression": LogisticRegression(
            max_iter=2000, random_state=SEED
        ),
    }
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    scores = {}
    for name, model in candidates.items():
        cv_scores = cross_val_score(model, X, y, cv=cv, scoring="accuracy")
        scores[name] = float(cv_scores.mean())
        print(f"  {name}: 5-fold CV accuracy {cv_scores.mean():.4f} "
              f"(+/- {cv_scores.std():.4f})")

    best_name = max(scores, key=scores.get)
    print(f"  -> selected {best_name}")

    # Held-out evaluation of the selected model type (honest estimate).
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )
    eval_model = candidates[best_name]
    eval_model.fit(X_train, y_train)
    pred = eval_model.predict(X_test)
    holdout_acc = float(accuracy_score(y_test, pred))
    print(f"  held-out test accuracy: {holdout_acc:.4f} "
          f"({len(X_test)} unique patterns)")
    print(classification_report(y_test, pred, zero_division=0))

    # Final model trained on all unique data.
    final_model = candidates[best_name]
    final_model.fit(X, y)
    joblib.dump(final_model, MODELS / "symptom_model.joblib", compress=3)
    (MODELS / "symptoms.json").write_text(json.dumps(symptoms, indent=2))

    return {
        "dataset": "Disease Symptom Prediction (132 symptoms, 41 conditions)",
        "raw_rows": raw_rows,
        "unique_rows_used": int(len(df)),
        "symptoms": len(symptoms),
        "conditions": int(y.nunique()),
        "model": best_name,
        "cv_accuracy": round(scores[best_name], 4),
        "all_cv_scores": {k: round(v, 4) for k, v in scores.items()},
        "holdout_accuracy": round(holdout_acc, 4),
        "note": "Duplicates removed before splitting; accuracy is on "
                "unique symptom patterns from a small curated dataset, "
                "NOT clinical validation.",
    }


DIABETES_COLUMNS = [
    "pregnancies", "glucose", "blood_pressure", "skin_thickness",
    "insulin", "bmi", "diabetes_pedigree", "age", "outcome",
]
DIABETES_FEATURES = DIABETES_COLUMNS[:-1]
ZERO_AS_MISSING = ["glucose", "blood_pressure", "skin_thickness", "insulin", "bmi"]


def train_diabetes_model():
    df = pd.read_csv(DATA / "pima_diabetes.csv", header=None, names=DIABETES_COLUMNS)
    for col in ZERO_AS_MISSING:
        df[col] = df[col].replace(0, np.nan)
    X = df[DIABETES_FEATURES]
    y = df["outcome"].astype(int)
    print(f"\nDiabetes data: {len(df)} rows, positive rate {y.mean():.3f}")

    candidates = {
        "logistic_regression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("model", LogisticRegression(max_iter=1000, random_state=SEED)),
        ]),
        "random_forest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("model", RandomForestClassifier(
                n_estimators=300, random_state=SEED, n_jobs=-1)),
        ]),
    }
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    scores = {}
    for name, model in candidates.items():
        cv_scores = cross_val_score(model, X, y, cv=cv, scoring="roc_auc")
        scores[name] = float(cv_scores.mean())
        print(f"  {name}: 5-fold CV ROC-AUC {cv_scores.mean():.4f} "
              f"(+/- {cv_scores.std():.4f})")

    best_name = max(scores, key=scores.get)
    print(f"  -> selected {best_name}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )
    eval_model = candidates[best_name]
    eval_model.fit(X_train, y_train)
    proba = eval_model.predict_proba(X_test)[:, 1]
    holdout_auc = float(roc_auc_score(y_test, proba))
    holdout_acc = float(accuracy_score(y_test, (proba >= 0.5).astype(int)))
    print(f"  held-out ROC-AUC {holdout_auc:.4f}, accuracy {holdout_acc:.4f}")

    final_model = candidates[best_name]
    final_model.fit(X, y)
    joblib.dump(final_model, MODELS / "diabetes_model.joblib", compress=3)

    return {
        "dataset": "Pima Indians Diabetes (UCI / NIDDK)",
        "rows": int(len(df)),
        "features": DIABETES_FEATURES,
        "model": best_name,
        "cv_roc_auc": round(scores[best_name], 4),
        "all_cv_scores": {k: round(v, 4) for k, v in scores.items()},
        "holdout_roc_auc": round(holdout_auc, 4),
        "holdout_accuracy": round(holdout_acc, 4),
        "note": "Trained on adult women of Pima Indian heritage; risk "
                "estimate may not generalise to all populations. "
                "Not a diagnosis.",
    }


def main():
    MODELS.mkdir(exist_ok=True)
    metrics = {
        "symptom_model": train_symptom_model(),
        "diabetes_model": train_diabetes_model(),
        "seed": SEED,
    }
    (MODELS / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print("\nSaved models + metrics.json to", MODELS)
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
