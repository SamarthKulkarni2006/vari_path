# VariPath

VariPath is a VTU BCS586 mini project for exploring missense variant classification with a trained Random Forest baseline. The Next.js interface sends a variant to a local FastAPI service, which loads the saved model and returns its predicted label and pathogenic-class score.

This is an academic prototype trained on a selected ClinVar subset. It is not clinically validated, its score is not calibrated, and it must not be used for healthcare decisions. Biochemical descriptors shown in the result are context only; they are not explanations of the Random Forest prediction.

## Run locally

Prerequisites: Node.js/npm and Python 3.10 or later. Run these commands from the project root in two separate terminals.

### Terminal 1: Python prediction API

```powershell
py -3 -m venv .venv
.venv\Scripts\python -m pip install -r requirements-ml.txt
.venv\Scripts\python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The health endpoint is [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health). The prediction endpoint accepts `POST /predict`.

### Terminal 2: Next.js frontend

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep both terminals running while using the app. If the API uses a different address, set `NEXT_PUBLIC_API_URL` in an ignored `.env.local` file and restart Next.js.

## Deploy to Vercel

The repository includes a `vercel.json` Services configuration for the Next.js frontend and FastAPI backend. Vercel builds them as separate services and routes `/api/*` requests to the prediction API. The backend service has its own `requirements.txt`, Python version setting, and copy of the Random Forest model artifact.

1. Push these deployment changes to GitHub.
2. In Vercel, choose **Add New... → Project**, import this GitHub repository, and deploy it as a **Services** project if asked for the framework preset.
3. Let Vercel read the configuration from `vercel.json`; do not set a separate root directory for the whole project.
4. After deployment, open `https://YOUR-DEPLOYMENT.vercel.app/api/health`. It should return a JSON status of `ok`.
5. Open the deployment URL and submit the TP53 R248W example to check the end-to-end prediction.

Vercel Services are currently in beta and use Vercel Functions billing. Review the current availability and usage limits for your account before relying on the deployment.

The backend deployment uses `backend/models/varipath_random_forest.joblib`; the training scripts save their artifact under the root `models/` folder. If you retrain the model, copy the newly generated artifact into `backend/models/` before deploying so the hosted API uses the updated model.

## Model and evaluation

- The saved estimator is `models/varipath_random_forest.joblib`.
- Model comparison and evaluation summaries are in `reports/`.
- `reports/model_comparison.json` reports five-fold grouped cross-validation on training data.
- `reports/random_forest_test_results.json` reports the final holdout results. The holdout had been used previously for a logistic-regression comparison; do not tune the model against these results.
- The input schema and feature encoding used by the API must match the saved estimator. Retrain and replace the artifact only by following the project preprocessing and modeling scripts.

## Project areas

- `app/`, `components/`, `hooks/`, `lib/`: Next.js interface, validation, API adapter, and browser history.
- `backend/main.py`: FastAPI validation and inference endpoint.
- `scripts/`: data preparation and model development scripts.
- `data/`: processed project dataset and documentation.
- `models/` and `reports/`: saved model artifact and evaluation outputs.

## API request example

```json
{
  "gene": "TP53",
  "wildType": "R",
  "mutant": "W",
  "position": 248
}
```
