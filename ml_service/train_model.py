"""
Trains a GradientBoosting / Logistic shortlist classifier on realistic
synthetic placement records (replaceable with historical DB exports).
Saves model artifact + evaluation metrics for project reports.
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score, confusion_matrix

FEATURE_COLS = [
    "cgpa_delta",
    "tenth_delta",
    "twelfth_delta",
    "backlog_excess",
    "mandatory_coverage",
    "preferred_coverage",
    "project_count",
    "has_resume",
]

def generate_dataset(n: int = 800, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    cgpa_delta = rng.normal(0.5, 1.0, n).clip(-3.0, 3.0)
    tenth_delta = rng.normal(5.0, 10.0, n).clip(-25.0, 25.0)
    twelfth_delta = rng.normal(4.0, 10.0, n).clip(-25.0, 25.0)
    backlog_excess = rng.choice([0, 0, 0, 0, 1, 2], size=n)
    mandatory_coverage = rng.uniform(0.0, 1.0, n)
    preferred_coverage = rng.uniform(0.0, 1.0, n)
    project_count = rng.integers(0, 6, size=n)
    has_resume = rng.choice([0, 1], size=n, p=[0.2, 0.8])

    logit = (
        -1.2
        + 0.85 * cgpa_delta
        + 0.03 * tenth_delta
        + 0.025 * twelfth_delta
        - 1.35 * backlog_excess
        + 2.35 * mandatory_coverage
        + 0.95 * preferred_coverage
        + 0.24 * project_count
        + 0.45 * has_resume
        + rng.normal(0, 0.45, n)
    )
    prob = 1.0 / (1.0 + np.exp(-logit))
    shortlisted = (prob >= 0.5).astype(int)

    return pd.DataFrame({
        "cgpa_delta": cgpa_delta,
        "tenth_delta": tenth_delta,
        "twelfth_delta": twelfth_delta,
        "backlog_excess": backlog_excess,
        "mandatory_coverage": mandatory_coverage,
        "preferred_coverage": preferred_coverage,
        "project_count": project_count,
        "has_resume": has_resume,
        "shortlisted": shortlisted,
    })

def main():
    out_dir = Path(__file__).parent / "artifacts"
    out_dir.mkdir(exist_ok=True)

    df = generate_dataset()
    X = df[FEATURE_COLS]
    y = df["shortlisted"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=7,
        random_state=42,
    )
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    probs = model.predict_proba(X_test)[:, 1]

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, preds)), 4),
        "f1": round(float(f1_score(y_test, preds)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probs)), 4),
        "confusion_matrix": confusion_matrix(y_test, preds).tolist(),
        "samples_train": len(X_train),
        "samples_test": len(X_test),
        "feature_importances": {
            col: round(float(imp), 4)
            for col, imp in zip(FEATURE_COLS, model.feature_importances_)
        },
    }

    joblib.dump(model, out_dir / "shortlist_rf.joblib")
    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print("Training complete!")
    print(json.dumps(metrics, indent=2))

if __name__ == "__main__":
    main()
