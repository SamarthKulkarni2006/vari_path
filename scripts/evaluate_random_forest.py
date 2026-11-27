"""Fit the selected Random Forest on train data and evaluate on the held-out set.

Run from the project folder with:
    .venv\\Scripts\\python scripts\\evaluate_random_forest.py

The test set is used for evaluation only. Do not adjust model settings based on
these results; use a new external dataset for a truly independent evaluation.
"""

import csv
import json
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]
TRAIN_FILE = PROJECT_ROOT / "data" / "clinvar_train_encoded.csv"
TEST_FILE = PROJECT_ROOT / "data" / "clinvar_test_encoded.csv"
BASELINE_FILE = PROJECT_ROOT / "reports" / "baseline_metrics.json"
MODEL_FILE = PROJECT_ROOT / "models" / "varipath_random_forest.joblib"
JSON_REPORT = PROJECT_ROOT / "reports" / "random_forest_test_results.json"
MARKDOWN_REPORT = PROJECT_ROOT / "reports" / "random_forest_test_results.md"
LABEL_TO_INT = {"benign": 0, "pathogenic": 1}
LABEL_ORDER = (0, 1)


def load_dataset(path: Path, expected_features: list[str] | None = None):
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        if not reader.fieldnames or "label" not in reader.fieldnames:
            raise ValueError(f"Expected a CSV with a label column: {path}")
        feature_names = [name for name in reader.fieldnames if name != "label"]
        if expected_features is not None and feature_names != expected_features:
            raise ValueError(f"Train/test feature columns differ: {path}")
        rows = list(reader)

    if not rows:
        raise ValueError(f"Dataset is empty: {path}")
    try:
        X = np.asarray([[float(row[name]) for name in feature_names] for row in rows], dtype=float)
        y = np.asarray([LABEL_TO_INT[row["label"]] for row in rows], dtype=int)
    except (KeyError, ValueError) as error:
        raise ValueError(f"Missing or unexpected data in {path}") from error
    return X, y, feature_names


def main() -> None:
    X_train, y_train, feature_names = load_dataset(TRAIN_FILE)
    X_test, y_test, _ = load_dataset(TEST_FILE, expected_features=feature_names)

    model = RandomForestClassifier(
        n_estimators=300,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)
    predictions = model.predict(X_test)
    pathogenic_scores = model.predict_proba(X_test)[:, list(model.classes_).index(1)]
    matrix = confusion_matrix(y_test, predictions, labels=LABEL_ORDER)

    metrics = {
        "accuracy": float(accuracy_score(y_test, predictions)),
        "balanced_accuracy": float(balanced_accuracy_score(y_test, predictions)),
        "precision_pathogenic": float(precision_score(y_test, predictions, pos_label=1, zero_division=0)),
        "recall_pathogenic": float(recall_score(y_test, predictions, pos_label=1, zero_division=0)),
        "f1_pathogenic": float(f1_score(y_test, predictions, pos_label=1, zero_division=0)),
        "roc_auc_pathogenic": float(roc_auc_score(y_test, pathogenic_scores)),
    }

    # Include the previously reported Logistic Regression result for context.
    with BASELINE_FILE.open("r", encoding="utf-8") as baseline_source:
        baseline = json.load(baseline_source)

    report = {
        "model": "Random Forest",
        "scikit_learn_version": sklearn.__version__,
        "train_rows": int(len(y_train)),
        "test_rows": int(len(y_test)),
        "positive_label": "pathogenic",
        "metrics": metrics,
        "confusion_matrix": {
            "label_order": ["benign", "pathogenic"],
            "rows_actual_columns_predicted": matrix.tolist(),
        },
        "logistic_regression_baseline_same_test_split": baseline["metrics"],
        "caveat": "The test split was previously used to report the Logistic Regression baseline. Treat this as a final comparison of the preselected Random Forest, and do not tune model settings on these test results.",
        "limitations": [
            "The data is a selected ClinVar subset and may not represent all variants.",
            "This is an academic prototype and is not validated for clinical use.",
        ],
    }

    MODEL_FILE.parent.mkdir(parents=True, exist_ok=True)
    JSON_REPORT.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "feature_names": feature_names}, MODEL_FILE)
    JSON_REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    baseline_metrics = baseline["metrics"]
    report_text = f"""# Random Forest Held-Out Test Results

The Random Forest was selected as the candidate based on five-fold grouped cross-validation on training data. It was then fitted on all {len(y_train)} training rows and evaluated on the {len(y_test)}-row test split.

## Test-set metrics

| Metric | Random Forest | Logistic Regression baseline |
| --- | ---: | ---: |
| Accuracy | {metrics['accuracy']:.3f} | {baseline_metrics['accuracy']:.3f} |
| Balanced accuracy | {metrics['balanced_accuracy']:.3f} | Not recorded |
| Precision (pathogenic) | {metrics['precision_pathogenic']:.3f} | {baseline_metrics['precision_pathogenic']:.3f} |
| Recall (pathogenic) | {metrics['recall_pathogenic']:.3f} | {baseline_metrics['recall_pathogenic']:.3f} |
| F1 (pathogenic) | {metrics['f1_pathogenic']:.3f} | {baseline_metrics['f1_pathogenic']:.3f} |
| ROC-AUC (pathogenic) | {metrics['roc_auc_pathogenic']:.3f} | {baseline_metrics['roc_auc_pathogenic']:.3f} |

Random Forest confusion matrix (rows=actual, columns=predicted; benign, pathogenic):

```text
{matrix.tolist()}
```

## Important limitation

The test split was also used earlier for the Logistic Regression baseline report. These results are useful for this academic project, but the test split should not be used to tune model settings. A new external dataset would be needed for an independent evaluation. Neither model is validated for clinical use.
"""
    MARKDOWN_REPORT.write_text(report_text, encoding="utf-8")

    print(f"Model: Random Forest ({sklearn.__version__})")
    print(f"Train rows: {len(y_train)}; test rows: {len(y_test)}")
    for metric, value in metrics.items():
        print(f"  {metric}: {value:.4f}")
    print("Confusion matrix (rows=actual, columns=predicted; benign, pathogenic):")
    for row in matrix.tolist():
        print(f"  {row}")
    print(f"Saved model: {MODEL_FILE}")
    print(f"Saved metrics: {JSON_REPORT}")
    print(f"Saved report: {MARKDOWN_REPORT}")


if __name__ == "__main__":
    main()
