"""FastAPI service for the saved VariPath Random Forest model."""

from pathlib import Path
import os
from typing import Literal

import joblib
import numpy as np
import sklearn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, model_validator


BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
PROJECT_MODEL_PATH = PROJECT_ROOT / "models" / "varipath_random_forest.joblib"
SERVICE_MODEL_PATH = BACKEND_DIR / "models" / "varipath_random_forest.joblib"
MODEL_PATH = SERVICE_MODEL_PATH if os.getenv("VERCEL") else PROJECT_MODEL_PATH
AMINO_ACIDS = set("ACDEFGHIKLMNPQRSTVWY")
ALLOWED_GENES = {"BRCA1", "TP53"}

artifact = joblib.load(MODEL_PATH)
model = artifact["model"]
feature_names: list[str] = artifact["feature_names"]
model_version = f"Random Forest baseline - scikit-learn {sklearn.__version__}"

app = FastAPI(
    title="VariPath Prediction API",
    description="Academic prototype API for the saved VariPath Random Forest model.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class VariantRequest(BaseModel):
    gene: str
    wildType: str
    mutant: str
    position: int = Field(ge=1)

    @field_validator("gene", mode="before")
    @classmethod
    def normalize_gene(cls, value: object) -> str:
        return str(value).strip().upper()

    @field_validator("gene")
    @classmethod
    def require_supported_gene(cls, value: str) -> str:
        if value not in ALLOWED_GENES:
            raise ValueError("gene must be BRCA1 or TP53")
        return value

    @field_validator("wildType", "mutant", mode="before")
    @classmethod
    def normalize_amino_acid(cls, value: object) -> str:
        return str(value).strip().upper()

    @field_validator("wildType", "mutant")
    @classmethod
    def require_standard_amino_acid(cls, value: str) -> str:
        if len(value) != 1 or value not in AMINO_ACIDS:
            raise ValueError("amino-acid values must be one of the 20 standard one-letter codes")
        return value

    @model_validator(mode="after")
    def require_substitution(self) -> "VariantRequest":
        if self.wildType == self.mutant:
            raise ValueError("wildType and mutant must be different")
        return self


class PredictionResponse(BaseModel):
    label: Literal["benign", "pathogenic"]
    pathogenicScore: float = Field(ge=0, le=1)
    modelVersion: str


@app.get("/health")
@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "modelVersion": model_version}


@app.post("/predict", response_model=PredictionResponse)
@app.post("/api/predict", response_model=PredictionResponse)
def predict_variant(request: VariantRequest) -> PredictionResponse:
    values = {name: 0 for name in feature_names}
    values[f"gene_{request.gene}"] = 1
    values[f"wild_type_{request.wildType}"] = 1
    values[f"mutant_{request.mutant}"] = 1
    values["position"] = request.position

    features = np.asarray([[values[name] for name in feature_names]], dtype=float)
    predicted_class = int(model.predict(features)[0])
    classes = list(model.classes_)
    pathogenic_index = classes.index(1)
    pathogenic_score = float(model.predict_proba(features)[0][pathogenic_index])

    return PredictionResponse(
        label="pathogenic" if predicted_class == 1 else "benign",
        pathogenicScore=pathogenic_score,
        modelVersion=model_version,
    )
