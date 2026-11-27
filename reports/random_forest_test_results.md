# Random Forest Held-Out Test Results

The Random Forest was selected as the candidate based on five-fold grouped cross-validation on training data. It was then fitted on all 811 training rows and evaluated on the 203-row test split.

## Test-set metrics

| Metric | Random Forest | Logistic Regression baseline |
| --- | ---: | ---: |
| Accuracy | 0.833 | 0.655 |
| Balanced accuracy | 0.834 | Not recorded |
| Precision (pathogenic) | 0.802 | 0.640 |
| Recall (pathogenic) | 0.853 | 0.600 |
| F1 (pathogenic) | 0.827 | 0.620 |
| ROC-AUC (pathogenic) | 0.900 | 0.733 |

Random Forest confusion matrix (rows=actual, columns=predicted; benign, pathogenic):

```text
[[88, 20], [14, 81]]
```

## Important limitation

The test split was also used earlier for the Logistic Regression baseline report. These results are useful for this academic project, but the test split should not be used to tune model settings. A new external dataset would be needed for an independent evaluation. Neither model is validated for clinical use.
