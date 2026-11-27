"""Create reproducible train/test CSVs without splitting duplicate variants.

Run from the project folder with:
    python scripts/split_clinvar.py

Groups are defined by the model inputs (gene, wild type, position, mutant).
All rows in a group stay in either train or test. The split is stratified by
the existing binary label as closely as possible while targeting 80/20 by row.
"""

import csv
import random
from collections import Counter, defaultdict
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
INPUT_FILE = PROJECT_ROOT / "data" / "clinvar_processed.csv"
TRAIN_FILE = PROJECT_ROOT / "data" / "clinvar_train.csv"
TEST_FILE = PROJECT_ROOT / "data" / "clinvar_test.csv"
TEST_FRACTION = 0.20
RANDOM_SEED = 42
GROUP_FIELDS = ("gene", "wild_type", "position", "mutant")


def main() -> None:
    with INPUT_FILE.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        fieldnames = reader.fieldnames
        rows = list(reader)

    if not fieldnames:
        raise ValueError(f"No header found in {INPUT_FILE}")

    groups = defaultdict(list)
    labels_by_group = {}
    for row in rows:
        key = tuple(row[field] for field in GROUP_FIELDS)
        label = row["label"]
        if key in labels_by_group and labels_by_group[key] != label:
            raise ValueError(f"Same input features have conflicting labels: {key}")
        labels_by_group[key] = label
        groups[key].append(row)

    groups_by_label = defaultdict(list)
    for key, label in labels_by_group.items():
        groups_by_label[label].append(key)

    rng = random.Random(RANDOM_SEED)
    test_groups = set()
    target_test_rows = {}
    actual_test_rows = {}

    for label in sorted(groups_by_label):
        label_groups = groups_by_label[label]
        rng.shuffle(label_groups)
        total_rows_for_label = sum(len(groups[key]) for key in label_groups)
        target = round(total_rows_for_label * TEST_FRACTION)
        target_test_rows[label] = target

        selected_rows = 0
        for key in label_groups:
            group_size = len(groups[key])
            before_gap = abs(target - selected_rows)
            after_gap = abs(target - (selected_rows + group_size))
            if after_gap < before_gap:
                test_groups.add(key)
                selected_rows += group_size
            if selected_rows >= target:
                break
        actual_test_rows[label] = selected_rows

    train_rows = []
    test_rows = []
    for row in rows:
        key = tuple(row[field] for field in GROUP_FIELDS)
        (test_rows if key in test_groups else train_rows).append(row)

    for filename, output_rows in ((TRAIN_FILE, train_rows), (TEST_FILE, test_rows)):
        with filename.open("w", encoding="utf-8", newline="") as output:
            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(output_rows)

    train_groups = {
        tuple(row[field] for field in GROUP_FIELDS) for row in train_rows
    }
    test_group_keys = {
        tuple(row[field] for field in GROUP_FIELDS) for row in test_rows
    }
    overlap = train_groups & test_group_keys

    print(f"Source rows: {len(rows)}")
    print(f"Unique variant groups: {len(groups)}")
    print(f"Training rows: {len(train_rows)} ({len(train_rows) / len(rows):.1%})")
    print(f"Test rows: {len(test_rows)} ({len(test_rows) / len(rows):.1%})")
    print("Training labels:", dict(Counter(row["label"] for row in train_rows)))
    print("Test labels:", dict(Counter(row["label"] for row in test_rows)))
    print("Target vs actual test rows per label:", {
        label: {"target": target_test_rows[label], "actual": actual_test_rows[label]}
        for label in sorted(target_test_rows)
    })
    print(f"Variant groups shared between files: {len(overlap)}")
    print(f"Train file: {TRAIN_FILE}")
    print(f"Test file: {TEST_FILE}")


if __name__ == "__main__":
    main()
