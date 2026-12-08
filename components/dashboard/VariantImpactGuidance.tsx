import { Microscope } from "lucide-react";
import { AnalysisResult } from "@/types/variant";
import { getAminoAcid } from "@/lib/aminoAcids";
import { Card } from "@/components/ui/Card";
import { GeneConditionInfo } from "@/components/dashboard/GeneConditionInfo";

interface VariantImpactGuidanceProps {
  result: AnalysisResult;
  referenceMatches: boolean;
}

export function VariantImpactGuidance({ result, referenceMatches }: VariantImpactGuidanceProps) {
  const { gene, wildType, mutant, position } = result.query;
  const reference = getAminoAcid(wildType);
  const replacement = getAminoAcid(mutant);

  if (!reference || !replacement) return null;

  const hydropathyDelta = +(replacement.hydropathy - reference.hydropathy).toFixed(1);
  const massDelta = +(replacement.molecularWeight - reference.molecularWeight).toFixed(2);
  const hydropathyDescription = hydropathyDelta === 0
    ? "The hydropathy value is unchanged."
    : `${Math.abs(hydropathyDelta).toFixed(1)} ${hydropathyDelta > 0 ? "higher" : "lower"} on the Kyte–Doolittle scale, a chemistry difference that may affect local interactions with water or nearby residues.`;
  const chargeDescription = reference.charge === replacement.charge
    ? `Both residues are categorized as ${reference.charge.toLowerCase()} at approximately pH 7, so this substitution does not change the simple charge category.`
    : `The simple charge category changes from ${reference.charge.toLowerCase()} to ${replacement.charge.toLowerCase()}, which may affect local electrostatic interactions.`;

  return (
    <div className="space-y-5">
      <Card className="border-slate-200/80 shadow-sm dark:border-slate-700/80">
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              <Microscope className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-sky-800 dark:text-sky-300">Interpretation</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Possible molecular effects</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {wildType}{position}{mutant} replaces {reference.name} with {replacement.name}. The points below summarize chemical differences between the two amino acids; their effect depends on the protein&apos;s structure and biological context.
              </p>
            </div>
          </div>

          {!referenceMatches && (
            <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              The entered reference residue does not match the FASTA sequence. Correct the variant before interpreting these chemistry notes.
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            <PropertyNote title="Charge" value={`${reference.charge} → ${replacement.charge}`}>
              {chargeDescription}
            </PropertyNote>
            <PropertyNote title="Hydropathy shift" value={`${hydropathyDelta > 0 ? "+" : ""}${hydropathyDelta}`}>
              {hydropathyDescription}
            </PropertyNote>
            <PropertyNote title="Residue mass change" value={`${massDelta > 0 ? "+" : ""}${massDelta} Da`}>
              The replacement residue is {massDelta > 0 ? "heavier" : "lighter"} by this amount. Mass alone does not predict protein function.
            </PropertyNote>
          </div>

          <p className="rounded-xl bg-slate-50/80 p-4 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            Amino-acid substitutions can influence protein folding, stability, and interactions. Experimental and clinical evidence helps establish the effect of a specific change.
          </p>
        </div>
      </Card>
      <GeneConditionInfo gene={gene} />
    </div>
  );
}

function PropertyNote({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/65 p-4 dark:border-slate-700/80 dark:bg-slate-900/45">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{title}</div>
      <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{value}</div>
      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{children}</p>
    </div>
  );
}

