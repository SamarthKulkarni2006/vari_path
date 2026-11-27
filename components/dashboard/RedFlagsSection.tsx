import React from "react";
import { Zap, Droplets, Scale, Hash } from "lucide-react";
import { BiochemicalFeatures, RedFlag } from "@/types/variant";
import { RedFlagCard } from "./RedFlagCard";

export interface RedFlagsSectionProps {
  features: BiochemicalFeatures;
  redFlags: RedFlag[];
}

export const RedFlagsSection: React.FC<RedFlagsSectionProps> = ({
  features,
  redFlags
}) => {
  // Extract or fallback for each card
  const blosumFlag = redFlags.find((f) =>
    f.title.toLowerCase().includes("blosum")
  ) ?? {
    title: "BLOSUM62 substitution score",
    value: `${features.blosum62Score > 0 ? "+" : ""}${features.blosum62Score}.0`,
    label: features.blosumLabel,
    severity: (features.blosum62Score < -1 ? "high" : features.blosum62Score < 1 ? "medium" : "low") as "high" | "medium" | "low",
    description: "A sequence-alignment score for this amino-acid substitution."
  };

  const hydroFlag = redFlags.find((f) =>
    f.title.toLowerCase().includes("hydropathy")
  ) ?? {
    title: "Hydropathy difference (Kyte-Doolittle)",
    value: `${features.hydropathyDelta > 0 ? "+" : ""}${features.hydropathyDelta.toFixed(1)}`,
    label: features.hydropathyLabel,
    severity: (Math.abs(features.hydropathyDelta) >= 3 ? "high" : Math.abs(features.hydropathyDelta) >= 1.5 ? "medium" : "low") as "high" | "medium" | "low",
    description: "Difference between the residues on the Kyte-Doolittle hydropathy scale."
  };

  const chargeFlag = redFlags.find((f) =>
    f.title.toLowerCase().includes("charge")
  ) ?? {
    title: "Charge difference",
    value: `${features.chargeBefore} → ${features.chargeAfter}`,
    label: features.chargeLabel,
    severity: (features.chargeBefore !== features.chargeAfter ? "medium" : "low") as "high" | "medium" | "low",
    description: "Residue charge categories at approximately pH 7."
  };

  const mwDeltaStr = `${features.molecularWeightDelta > 0 ? "+" : ""}${features.molecularWeightDelta.toFixed(2)} Da`;
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Biochemical descriptors</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Calculated from residue properties; these descriptors are not explanations of the model output.
          </p>
        </div>
      </div>

      {/* 3 Red Flag Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: BLOSUM62 */}
        <RedFlagCard
          title={blosumFlag.title}
          value={blosumFlag.value}
          label={features.blosumLabel}
          description={blosumFlag.description}
          severity={blosumFlag.severity}
          icon={<Hash className="w-4 h-4 text-emerald-600" />}
          tooltipText="BLOSUM62 is a sequence-alignment score for an amino-acid substitution. It is not used by the Random Forest model."
        />

        {/* Card 2: Hydropathy */}
        <RedFlagCard
          title={hydroFlag.title}
          value={hydroFlag.value}
          label={features.hydropathyLabel}
          description={hydroFlag.description}
          severity={hydroFlag.severity}
          icon={<Droplets className="w-4 h-4 text-blue-600" />}
          tooltipText="This is the difference between the residues' values on the Kyte-Doolittle hydropathy scale."
        />

        {/* Card 3: Electrostatic Change */}
        <RedFlagCard
          title={chargeFlag.title}
          value={chargeFlag.value}
          label={features.chargeLabel}
          description={chargeFlag.description}
          severity={chargeFlag.severity}
          icon={<Zap className="w-4 h-4 text-amber-500" />}
          tooltipText="Shows the residue charge categories used by this app at approximately pH 7. It is not a clinical interpretation."
        />
      </div>

      {/* Molecular-weight descriptor */}
      <div className="grid grid-cols-1 gap-4">
        {/* Δ Molecular Weight */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Scale className="w-4 h-4 text-indigo-600" />
            </span>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Δ Molecular Weight
              </span>
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                {mwDeltaStr}
              </span>
            </div>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {Math.abs(features.molecularWeightDelta) > 25
              ? "Steric volume disparity"
              : "Moderate steric footprint"}
          </span>
        </div>
      </div>
    </section>
  );
};
