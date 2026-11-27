"""One-hot encode the model inputs in the fixed ClinVar train/test split.

Run from the project folder with:
    python scripts/encode_clinvar.py

The category lists are defined from the project's stated scope (TP53, BRCA1,
and the 20 standard amino acids), not learned from the test rows. Variant
identifiers, descriptions, and ClinVar classification text are excluded from
the model input columns.
"""

import csv
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data"

GENES = ("BRCA1", "TP53")
AMINO_ACIDS = tuple("ACDEFGHIKLMNPQRSTVWY")
INPUT_FILES = {
    "train": DATA_DIR / "clinvar_train.csv",
    "test": DATA_DIR / "clinvar_test.csv",
}
OUTPUT_FILES = {
    "train": DATA_DIR / "clinvar_train_encoded.csv",
    "test": DATA_DIR / "clinvar_test_encoded.csv",
}


def model_columns() -> list[str]:
    columns = [f"gene_{gene}" for gene in GENES]
    columns.extend(f"wild_type_{amino_acid}" for amino_acid in AMINO_ACIDS)
    columns.extend(f"mutant_{amino_acid}" for amino_acid in AMINO_ACIDS)
    columns.extend(("position", "label"))
    return columns


def encode_row(row: dict[str, str]) -> dict[str, object]:
    gene = row["gene"]
    wild_type = row["wild_type"]
    mutant = row["mutant"]

    if gene not in GENES:
        raise ValueError(f"Unexpected gene {gene!r} in {row['accession']}")
    if wild_type not in AMINO_ACIDS or mutant not in AMINO_ACIDS:
        raise ValueError(f"Unexpected amino-acid code in {row['accession']}")
    if not row["position"].isdigit():
        raise ValueError(f"Position is not numeric in {row['accession']}")
    if row["label"] not in {"benign", "pathogenic"}:
        raise ValueError(f"Unexpected label {row['label']!r} in {row['accession']}")

    encoded = {column: 0 for column in model_columns()}
    encoded[f"gene_{gene}"] = 1
    encoded[f"wild_type_{wild_type}"] = 1
    encoded[f"mutant_{mutant}"] = 1
    encoded["position"] = int(row["position"])
    encoded["label"] = row["label"]
    return encoded


def main() -> None:
    columns = model_columns()
    for split, input_file in INPUT_FILES.items():
        with input_file.open("r", encoding="utf-8-sig", newline="") as source:
            rows = list(csv.DictReader(source))

        encoded_rows = [encode_row(row) for row in rows]
        with OUTPUT_FILES[split].open("w", encoding="utf-8", newline="") as output:
            writer = csv.DictWriter(output, fieldnames=columns)
            writer.writeheader()
            writer.writerows(encoded_rows)

        print(f"{split.title()}: {len(encoded_rows)} rows, {len(columns) - 1} numeric input features")
        print(f"Output: {OUTPUT_FILES[split]}")


if __name__ == "__main__":
    main()
