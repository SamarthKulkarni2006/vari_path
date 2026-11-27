"""Train and evaluate an introductory logistic-regression baseline.

Run from the project folder with:
    .venv\\Scripts\\python scripts/train_baseline.py

The script reads the fixed encoded split, fits position scaling on training
data only, evaluates once on the held-out test file, and saves the model and
metrics. This is an academic baseline, not a clinical prediction system.
"""

import csv
import json
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


PROJECT_ROOT = Path(__file__).resolve().parents[1]
TRAIN_FILE = PROJECT_ROOT / "data" / "clinvar_train_encoded.csv"
TEST_FILE = PROJECT_ROOT / "data" / "clinvar_test_encoded.csv"
MODEL_FILE = PROJECT_ROOT / "models" / "varipath_logistic_regression.joblib"
METRICS_FILE = PROJECT_ROOT / "reports" / "baseline_metrics.json"
REPORT_FILE = PROJECT_ROOT / "reports" / "baseline_results.md"
POSITIVE_LABEL = "pathogenic"
LABEL_ORDER = ("benign", "pathogenic")


def load_dataset(path: Path, expected_features: list[str] | None = None):
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        if not reader.fieldnames or "label" not in reader.fieldnames:
            raise ValueError(f"Expected a CSV with a label column: {path}")
        feature_names = [name for name in reader.fieldnames if name != "label"]
        if expected_features is not None and feature_names != expected_features:
            raise ValueError(f"Feature columns differ between train and test: {path}")

        rows = list(reader)

    if not rows:
        raise ValueError(f"Dataset is empty: {path}")

    try:
        features = np.asarray(
            [[float(row[name]) for name in feature_names] for row in rows],
            dtype=float,
        )
    except (KeyError, ValueError) as error:
        raise ValueError(f"Non-numeric or missing model feature in {path}") from error

    labels = np.asarray([row["label"] for row in rows], dtype=str)
    if not set(labels).issubset(set(LABEL_ORDER)):
        raise ValueError(f"Unexpected target label in {path}")
    return features, labels, feature_names


def main() -> None:
    X_train, y_train, feature_names = load_dataset(TRAIN_FILE)
    X_test, y_test, _ = load_dataset(TEST_FILE, expected_features=feature_names)

    position_index = feature_names.index("position")
    preprocessing = ColumnTransformer(
        transformers=[("scale_position", StandardScaler(), [position_index])],
        remainder="passthrough",
    )
    model = Pipeline(
        steps=[
            ("preprocessing", preprocessing),
            (
                "classifier",
                LogisticRegression(
                    l1_ratio=0.0,
                    max_iter=2000,
                    random_state=42,
                ),
            ),
        ]
    )

    # Fit all learned transformations and the classifier using training data only.
    model.fit(X_train, y_train)
    predictions = model.predict(X_test)
    positive_index = list(model.named_steps["classifier"].classes_).index(POSITIVE_LABEL)
    pathogenic_scores = model.predict_proba(X_test)[:, positive_index]
    matrix = confusion_matrix(y_test, predictions, labels=LABEL_ORDER)

    metrics = {
        "model": "Logistic Regression baseline",
        "scikit_learn_version": sklearn.__version__,
        "train_rows": int(len(y_train)),
        "test_rows": int(len(y_test)),
        "positive_label": POSITIVE_LABEL,
        "input_feature_count": int(len(feature_names)),
        "position_scaling": "StandardScaler fitted inside the training pipeline",
        "metrics": {
            "accuracy": float(accuracy_score(y_test, predictions)),
            "precision_pathogenic": float(
                precision_score(y_test, predictions, pos_label=POSITIVE_LABEL, zero_division=0)
            ),
            "recall_pathogenic": float(
                recall_score(y_test, predictions, pos_label=POSITIVE_LABEL, zero_division=0)
            ),
            "f1_pathogenic": float(
                f1_score(y_test, predictions, pos_label=POSITIVE_LABEL, zero_division=0)
            ),
            "roc_auc_pathogenic": float(roc_auc_score(
                (y_test == POSITIVE_LABEL).astype(int), pathogenic_scores
            )),
        },
        "confusion_matrix": {
            "label_order": list(LABEL_ORDER),
            "rows_actual_columns_predicted": matrix.tolist(),
        },
        "limitations": [
            "This is an academic baseline evaluated on one held-out split.",
            "ClinVar labels and this selected dataset may not represent all variants.",
            "This model is not validated for clinical use.",
        ],
    }

    MODEL_FILE.parent.mkdir(parents=True, exist_ok=True)
    METRICS_FILE.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"pipeline": model, "feature_names": feature_names}, MODEL_FILE)
    METRICS_FILE.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    report = f"""# Logistic Regression Baseline Results

This is an initial academic baseline for the VariPath project. It is not a clinically validated prediction system.

## Evaluation setup

- Training rows: {len(y_train)}
- Held-out test rows: {len(y_test)}
- Input features: {len(feature_names)} encoded variant features
- Target class treated as positive: `{POSITIVE_LABEL}`
- Position scaling: fitted as part of the training pipeline, using training rows only
- scikit-learn version: {sklearn.__version__}

## Test-set metrics

| Metric | Result |
| --- | ---: |
| Accuracy | {metrics['metrics']['accuracy']:.3f} |
| Precision (pathogenic) | {metrics['metrics']['precision_pathogenic']:.3f} |
| Recall (pathogenic) | {metrics['metrics']['recall_pathogenic']:.3f} |
| F1 (pathogenic) | {metrics['metrics']['f1_pathogenic']:.3f} |
| ROC-AUC (pathogenic) | {metrics['metrics']['roc_auc_pathogenic']:.3f} |

Confusion matrix, with rows as actual labels and columns as predicted labels in the order benign, pathogenic:

```text
{matrix.tolist()}
```

## Limitations

- This result comes from one held-out split of the selected ClinVar dataset.
- ClinVar classifications and this dataset selection may not represent all variants.
- These metrics are for an academic prototype and do not establish clinical reliability.
"""
    REPORT_FILE.write_text(report, encoding="utf-8")

    print(f"Model: {metrics['model']}")
    print(f"scikit-learn: {sklearn.__version__}")
    print(f"Train rows: {len(y_train)}; test rows: {len(y_test)}")
    print("Metrics:")
    for name, value in metrics["metrics"].items():
        print(f"  {name}: {value:.4f}")
    print("Confusion matrix (rows=actual, columns=predicted; benign, pathogenic):")
    for row in matrix.tolist():
        print(f"  {row}")
    print(f"Saved model: {MODEL_FILE}")
    print(f"Saved metrics: {METRICS_FILE}")
    print(f"Saved report: {REPORT_FILE}")


if __name__ == "__main__":
    main()
