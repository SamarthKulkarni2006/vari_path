import { BarChart2, Info } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Disclaimer } from "@/components/ui/Disclaimer";
import comparison from "@/reports/model_comparison.json";
import holdout from "@/reports/random_forest_test_results.json";

const modelNames = ["Logistic Regression", "Random Forest"] as const;
const metricKeys = [
  ["Accuracy", "accuracy"],
  ["Balanced accuracy", "balanced_accuracy"],
  ["Pathogenic precision", "precision_pathogenic"],
  ["Pathogenic recall", "recall_pathogenic"],
  ["Pathogenic F1", "f1_pathogenic"],
  ["ROC-AUC", "roc_auc_pathogenic"],
] as const;

export default function AnalyticsPage() {
  const matrix = holdout.confusion_matrix.rows_actual_columns_predicted;
  const metrics = holdout.metrics;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2">
          <Badge variant="brand" size="sm">Academic evaluation</Badge>
          <span className="text-xs text-slate-400">Selected ClinVar subset</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5 mt-1">
          <BarChart2 className="w-6 h-6 text-emerald-600" /> Model performance
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Training-fold comparison and the saved Random Forest holdout evaluation. These results are not clinical validation.
        </p>
      </div>

      <div role="note" className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-200 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed">
          Candidate comparison uses {comparison.splitter} with {comparison.folds} folds on {comparison.training_rows} training rows. The separate holdout contains {holdout.test_rows} rows; its logistic baseline had previously been reported, so do not tune using those results.
        </p>
      </div>

      <Card title="Candidate comparison" subtitle={`Mean metrics across ${comparison.folds}-fold grouped cross-validation on training data`}>
        <div className="overflow-x-auto -mx-5 -mb-5">
          <table className="w-full text-left text-xs border-collapse">
            <thead><tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
              <th className="py-3 px-4">Model</th>{metricKeys.map(([label]) => <th className="py-3 px-4" key={label}>{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {modelNames.map((name) => {
                const model = comparison.models[name];
                return <tr key={name} className={name === "Random Forest" ? "bg-emerald-50/50 dark:bg-emerald-950/20" : ""}>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{name}{name === "Random Forest" ? " · selected" : ""}</td>
                  {metricKeys.map(([label, key]) => <td className="py-3.5 px-4 font-mono" key={label}>{(model[key as keyof typeof model] as {mean:number}).mean.toFixed(3)}</td>)}
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="Random Forest holdout metrics" subtitle={`${holdout.test_rows} held-out records · positive class: pathogenic`}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {Object.entries(metrics).map(([name, value]) => <div key={name} className="rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
              <dt className="text-xs text-slate-500">{name.replaceAll("_", " ")}</dt>
              <dd className="font-bold font-mono text-slate-900 dark:text-white mt-1">{(value * 100).toFixed(1)}%</dd>
            </div>)}
          </dl>
        </Card>

        <Card title="Holdout confusion matrix" subtitle="Rows: actual label · columns: predicted label">
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div /> <div className="font-semibold text-slate-500">Predicted benign</div><div className="font-semibold text-slate-500">Predicted pathogenic</div>
            <div className="font-semibold text-slate-500 self-center">Actual benign</div>
            <div className="rounded-lg p-4 bg-emerald-50 dark:bg-emerald-950/30 text-xl font-bold">{matrix[0][0]}</div>
            <div className="rounded-lg p-4 bg-amber-50 dark:bg-amber-950/30 text-xl font-bold">{matrix[0][1]}</div>
            <div className="font-semibold text-slate-500 self-center">Actual pathogenic</div>
            <div className="rounded-lg p-4 bg-amber-50 dark:bg-amber-950/30 text-xl font-bold">{matrix[1][0]}</div>
            <div className="rounded-lg p-4 bg-emerald-50 dark:bg-emerald-950/30 text-xl font-bold">{matrix[1][1]}</div>
          </div>
        </Card>
      </div>
      <Disclaimer />
    </div>
  );
}
