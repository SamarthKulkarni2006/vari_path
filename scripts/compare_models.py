"""Compare Logistic Regression and Random Forest with grouped CV on train data.

Run from the project folder with:
    .venv\\Scripts\\python scripts\\compare_models.py

The held-out test file is deliberately not loaded by this script. Rows with
the same gene/amino-acid substitution/position are assigned to one fold.
"""

import csv
import json
from pathlib import Path

import numpy as np
import sklearn
from sklearn.base import clone
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


PROJECT_ROOT = Path(__file__).resolve().parents[1]
ENCODED_TRAIN_FILE = PROJECT_ROOT / "data" / "clinvar_train_encoded.csv"
RAW_TRAIN_FILE = PROJECT_ROOT / "data" / "clinvar_train.csv"
JSON_REPORT = PROJECT_ROOT / "reports" / "model_comparison.json"
MARKDOWN_REPORT = PROJECT_ROOT / "reports" / "model_comparison.md"
LABEL_TO_INT = {"benign": 0, "pathogenic": 1}
GROUP_FIELDS = ("gene", "wild_type", "position", "mutant")
RANDOM_SEED = 42
FOLDS = 5
METRIC_NAMES = (
    "accuracy",
    "balanced_accuracy",
    "precision_pathogenic",
    "recall_pathogenic",
    "f1_pathogenic",
    "roc_auc_pathogenic",
)


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def build_models(feature_names: list[str]) -> dict[str, Pipeline]:
    position_index = feature_names.index("position")
    logistic_preprocessing = ColumnTransformer(
        transformers=[("scale_position", StandardScaler(), [position_index])],
        remainder="passthrough",
    )
    return {
        "Logistic Regression": Pipeline(
            steps=[
                ("preprocessing", logistic_preprocessing),
                (
                    "classifier",
                    LogisticRegression(
                        l1_ratio=0.0,
                        max_iter=2000,
                        random_state=RANDOM_SEED,
                    ),
                ),
            ]
        ),
        "Random Forest": Pipeline(
            steps=[
                (
                    "classifier",
                    RandomForestClassifier(
                        n_estimators=300,
                        min_samples_leaf=2,
                        random_state=RANDOM_SEED,
                        n_jobs=-1,
                    ),
                )
            ]
        ),
    }


def score_model(model: Pipeline, X, y_true: np.ndarray) -> dict[str, float]:
    predictions = model.predict(X)
    classifier = model.named_steps["classifier"]
    positive_index = list(classifier.classes_).index(1)
    pathogenic_scores = model.predict_proba(X)[:, positive_index]
    return {
        "accuracy": float(accuracy_score(y_true, predictions)),
        "balanced_accuracy": float(balanced_accuracy_score(y_true, predictions)),
        "precision_pathogenic": float(precision_score(y_true, predictions, pos_label=1, zero_division=0)),
        "recall_pathogenic": float(recall_score(y_true, predictions, pos_label=1, zero_division=0)),
        "f1_pathogenic": float(f1_score(y_true, predictions, pos_label=1, zero_division=0)),
        "roc_auc_pathogenic": float(roc_auc_score(y_true, pathogenic_scores)),
    }


def main() -> None:
    encoded_rows = read_csv(ENCODED_TRAIN_FILE)
    raw_rows = read_csv(RAW_TRAIN_FILE)
    if len(encoded_rows) != len(raw_rows):
        raise ValueError("Raw and encoded training files have different row counts")

    feature_names = [name for name in encoded_rows[0] if name != "label"]
    X = np.asarray(
        [[float(row[name]) for name in feature_names] for row in encoded_rows],
        dtype=float,
    )
    try:
        y = np.asarray([LABEL_TO_INT[row["label"]] for row in encoded_rows], dtype=int)
    except KeyError as error:
        raise ValueError(f"Unexpected target label: {error.args[0]}") from error

    if any(encoded["label"] != raw["label"] for encoded, raw in zip(encoded_rows, raw_rows)):
        raise ValueError("Raw and encoded training labels do not match row by row")

    groups = np.asarray([
        "|".join(row[field] for field in GROUP_FIELDS) for row in raw_rows
    ])
    if len(set(groups)) == len(groups):
        print("Note: no duplicate input groups were found in the training file.")

    splitter = StratifiedGroupKFold(
        n_splits=FOLDS,
        shuffle=True,
        random_state=RANDOM_SEED,
    )
    models = build_models(feature_names)
    fold_results = {name: [] for name in models}
    fold_summaries = []

    for fold_number, (train_indices, validation_indices) in enumerate(
        splitter.split(X, y, groups), start=1
    ):
        train_groups = set(groups[train_indices])
        validation_groups = set(groups[validation_indices])
        overlap = train_groups & validation_groups
        if overlap:
            raise RuntimeError(f"Duplicate variant groups crossed fold {fold_number}")

        fold_summaries.append({
            "fold": fold_number,
            "train_rows": int(len(train_indices)),
            "validation_rows": int(len(validation_indices)),
            "train_groups": int(len(train_groups)),
            "validation_groups": int(len(validation_groups)),
            "shared_groups": 0,
            "validation_labels": {
                "benign": int(np.sum(y[validation_indices] == 0)),
                "pathogenic": int(np.sum(y[validation_indices] == 1)),
            },
        })

        for name, estimator in models.items():
            fitted = clone(estimator)
            fitted.fit(X[train_indices], y[train_indices])
            fold_results[name].append(
                score_model(fitted, X[validation_indices], y[validation_indices])
            )

    summaries = {}
    for name, results in fold_results.items():
        summaries[name] = {
            metric: {
                "mean": float(np.mean([result[metric] for result in results])),
                "std": float(np.std([result[metric] for result in results], ddof=0)),
            }
            for metric in METRIC_NAMES
        }

    report = {
        "purpose": "Compare candidate models using training data only; the held-out test set is not loaded.",
        "scikit_learn_version": sklearn.__version__,
        "splitter": "StratifiedGroupKFold",
        "folds": FOLDS,
        "random_seed": RANDOM_SEED,
        "training_rows": int(len(y)),
        "unique_variant_groups": int(len(set(groups))),
        "fold_details": fold_summaries,
        "models": summaries,
        "interpretation_note": "Choose candidates using these training-fold results, then evaluate the chosen approach on the held-out test file. Results are academic and not clinical validation.",
    }
    JSON_REPORT.parent.mkdir(parents=True, exist_ok=True)
    JSON_REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    lines = [
        "# Model Comparison: Grouped Cross-Validation",
        "",
        "This comparison uses the training split only. The held-out test file is not read.",
        "",
        f"- Split method: StratifiedGroupKFold ({FOLDS} folds, seed {RANDOM_SEED})",
        f"- Training rows: {len(y)}",
        f"- Unique input groups: {len(set(groups))}",
        "- Duplicate variant groups shared between a fold's train and validation parts: 0",
        f"- scikit-learn: {sklearn.__version__}",
        "",
        "Metrics below are mean ± standard deviation across folds.",
        "",
        "| Model | Accuracy | Balanced accuracy | Pathogenic precision | Pathogenic recall | Pathogenic F1 | Pathogenic ROC-AUC |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for name, result in summaries.items():
        cells = [name]
        for metric in METRIC_NAMES:
            stats = result[metric]
            cells.append(f"{stats['mean']:.3f} ± {stats['std']:.3f}")
        lines.append("| " + " | ".join(cells) + " |")
    lines.extend([
        "",
        "Use these training-fold results to select a candidate. Evaluate the selected approach on the held-out test split afterward. These results are for an academic prototype and do not establish clinical reliability.",
        "",
    ])
    MARKDOWN_REPORT.write_text("\n".join(lines), encoding="utf-8")

    print(f"Grouped CV: {FOLDS} folds; {len(y)} training rows; {len(set(groups))} variant groups")
    print("Shared duplicate groups in any fold: 0")
    for name, result in summaries.items():
        print(f"{name}:")
        for metric in METRIC_NAMES:
            stats = result[metric]
            print(f"  {metric}: {stats['mean']:.4f} +/- {stats['std']:.4f}")
    print(f"Saved JSON report: {JSON_REPORT}")
    print(f"Saved report: {MARKDOWN_REPORT}")


if __name__ == "__main__":
    main()
