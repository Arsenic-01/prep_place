# PrepPlace ML Service (Free Local FastAPI)

Optional Python microservice providing:
- **SHAP + RandomForest** shortlist probability (`/predict-shortlist`)
- **all-MiniLM-L6-v2** semantic resume-to-JD matching (`/semantic-match`)
- **scikit-learn KMeans** cohort clustering (`/cluster-cohorts`)

## Setup & Run
```bash
cd ml_service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python train_model.py
uvicorn app:app --reload --port 8000
```

`train_model.py` prints Accuracy, F1, ROC-AUC, Confusion Matrix, and Feature Importances and saves them to `artifacts/metrics.json`.
