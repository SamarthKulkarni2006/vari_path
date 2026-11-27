# Model Comparison: Grouped Cross-Validation

This comparison uses the training split only. The held-out test file is not read.

- Split method: StratifiedGroupKFold (5 folds, seed 42)
- Training rows: 811
- Unique input groups: 781
- Duplicate variant groups shared between a fold's train and validation parts: 0
- scikit-learn: 1.9.1

Metrics below are mean ± standard deviation across folds.

| Model | Accuracy | Balanced accuracy | Pathogenic precision | Pathogenic recall | Pathogenic F1 | Pathogenic ROC-AUC |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Logistic Regression | 0.700 ± 0.026 | 0.698 ± 0.026 | 0.686 ± 0.036 | 0.666 ± 0.075 | 0.673 ± 0.036 | 0.755 ± 0.044 |
| Random Forest | 0.859 ± 0.018 | 0.859 ± 0.018 | 0.844 ± 0.031 | 0.860 ± 0.043 | 0.851 ± 0.020 | 0.917 ± 0.010 |

Use these training-fold results to select a candidate. Evaluate the selected approach on the held-out test split afterward. These results are for an academic prototype and do not establish clinical reliability.
