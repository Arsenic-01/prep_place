"""
PrepPlace Local ML Microservice (100% free, CPU-friendly):
  - /predict-shortlist  : RandomForest shortlist probability + SHAP values
  - /semantic-match     : all-MiniLM-L6-v2 cosine similarity between resume/projects & JD
  - /cluster-cohorts    : scikit-learn KMeans student skill-gap cohorts
"""
from pathlib import Path
from typing import List, Optional
import numpy as np
import pandas as pd
import joblib
import shap
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.cluster import KMeans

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

app = FastAPI(title="PrepPlace ML Service", version="1.0.0")

ARTIFACT_PATH = Path(__file__).parent / "artifacts" / "shortlist_rf.joblib"
_model = None
_explainer = None
_embedder = None


def get_model():
    global _model, _explainer
    if _model is None and ARTIFACT_PATH.exists():
        _model = joblib.load(ARTIFACT_PATH)
        _explainer = shap.TreeExplainer(_model)
    return _model, _explainer


def get_embedder():
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer
        _embedder = SentenceTransformer("all-MiniLM-L6-v2")
    return _embedder


class ShortlistRequest(BaseModel):
    cgpa_delta: float = 0.0
    tenth_delta: float = 0.0
    twelfth_delta: float = 0.0
    backlog_excess: int = 0
    mandatory_coverage: float = 0.0  # 0..1
    preferred_coverage: float = 0.0  # 0..1
    project_count: int = 0
    has_resume: int = 1


class SemanticMatchRequest(BaseModel):
    candidate_texts: List[str]
    requirement_texts: List[str]


class CohortRequest(BaseModel):
    matrix: List[List[float]]
    n_clusters: Optional[int] = 3


@app.get("/health")
def health():
    model, _ = get_model()
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/predict-shortlist")
def predict_shortlist(req: ShortlistRequest):
    model, explainer = get_model()
    if model is None or explainer is None:
        return {"error": "Model not trained yet. Run: python train_model.py"}

    row = pd.DataFrame([req.model_dump()])[FEATURE_COLS]
    prob = float(model.predict_proba(row)[0][1])

    shap_vals = explainer.shap_values(row)
    # Binary classification output shape varies across SHAP versions
    if isinstance(shap_vals, list):
        contribs = shap_vals[1][0]
        base = float(explainer.expected_value[1])
    elif len(np.shape(shap_vals)) == 3:
        contribs = shap_vals[0, :, 1]
        base = float(explainer.expected_value[1])
    else:
        contribs = shap_vals[0]
        base = float(np.ravel(explainer.expected_value)[0])

    return {
        "probability": round(prob * 100),
        "base_rate": round(base * 100),
        "contributions": [
            {"feature": col, "impact_pct": round(float(val) * 100, 1)}
            for col, val in zip(FEATURE_COLS, contribs)
        ],
    }


@app.post("/semantic-match")
def semantic_match(req: SemanticMatchRequest):
    if not req.candidate_texts or not req.requirement_texts:
        return {"matches": []}

    embedder = get_embedder()
    cand_emb = embedder.encode(req.candidate_texts, normalize_embeddings=True)
    req_emb = embedder.encode(req.requirement_texts, normalize_embeddings=True)

    sim_matrix = np.matmul(req_emb, cand_emb.T)
    matches = []
    for i, r_text in enumerate(req.requirement_texts):
        best_idx = int(np.argmax(sim_matrix[i]))
        matches.append({
            "requirement": r_text,
            "best_evidence": req.candidate_texts[best_idx],
            "cosine_similarity": round(float(sim_matrix[i][best_idx]), 4),
        })
    return {"matches": matches}


@app.post("/cluster-cohorts")
def cluster_cohorts(req: CohortRequest):
    if not req.matrix:
        return {"labels": []}
    k = min(req.n_clusters or 3, len(req.matrix))
    km = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = km.fit_predict(np.array(req.matrix)).tolist()
    return {"labels": labels, "n_clusters": k}
