# Logistic Regression Baseline Results

This is an initial academic baseline for the VariPath project. It is not a clinically validated prediction system.

## Evaluation setup

- Training rows: 811
- Held-out test rows: 203
- Input features: 43 encoded variant features
- Target class treated as positive: `pathogenic`
- Position scaling: fitted as part of the training pipeline, using training rows only
- scikit-learn version: 1.9.1

## Test-set metrics

| Metric | Result |
| --- | ---: |
| Accuracy | 0.655 |
| Precision (pathogenic) | 0.640 |
| Recall (pathogenic) | 0.600 |
| F1 (pathogenic) | 0.620 |
| ROC-AUC (pathogenic) | 0.733 |

Confusion matrix, with rows as actual labels and columns as predicted labels in the order benign, pathogenic:

```text
[[76, 32], [38, 57]]
```

## Limitations

- This result comes from one held-out split of the selected ClinVar dataset.
- ClinVar classifications and this dataset selection may not represent all variants.
- These metrics are for an academic prototype and do not establish clinical reliability.
