import React from "react";
import { Info } from "lucide-react";
import { FeatureContribution } from "@/types/variant";

export interface FeatureContributionChartProps {
  contributions: FeatureContribution[];
}

export const FeatureContributionChart: React.FC<FeatureContributionChartProps> = ({
  contributions,
}) => (
  <section className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
    <h2 className="text-base font-bold text-slate-900 dark:text-white">
      About this model's output
    </h2>
    {contributions.length > 0 ? (
      <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
        {contributions.map((item) => (
          <li key={item.feature} className="flex justify-between gap-4">
            <span>{item.feature}</span>
            <span>{item.impact.toFixed(3)}</span>
          </li>
        ))}
      </ul>
    ) : (
      <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
        <p>
          This Random Forest baseline does not provide case-specific feature explanations. The biochemical descriptors above are context only and are not explanations of this model score.
        </p>
      </div>
    )}
  </section>
);
