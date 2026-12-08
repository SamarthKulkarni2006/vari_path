import { ArrowUpRight, HeartPulse, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface GeneConditionInfoProps {
  gene: string;
}

const geneInformation = {
  TP53: {
    condition: "Li-Fraumeni syndrome",
    overview:
      "Some confirmed inherited disease-causing TP53 variants are associated with Li-Fraumeni syndrome, a condition linked to higher risk of several cancers, including soft-tissue and bone sarcomas, brain tumors, adrenocortical cancer, and early-onset breast cancer.",
    care:
      "Care is planned by a hereditary-cancer team. It may include a tailored surveillance plan for earlier detection. If cancer develops, the oncology team selects treatment based on the cancer and the person’s situation.",
    sourceLabel: "MedlinePlus: Li-Fraumeni syndrome",
    sourceUrl: "https://medlineplus.gov/genetics/condition/li-fraumeni-syndrome/",
  },
  BRCA1: {
    condition: "Hereditary breast and ovarian cancer",
    overview:
      "Some confirmed inherited disease-causing BRCA1 variants are associated with increased risk of breast, ovarian, fallopian-tube, and primary peritoneal cancers. The exact risks vary between people.",
    care:
      "A specialist may discuss screening and risk-management options. If cancer develops, treatment is chosen using the cancer type, test results, and the person’s circumstances.",
    sourceLabel: "NCI: BRCA gene changes and care options",
    sourceUrl: "https://www.cancer.gov/about-cancer/causes-prevention/genetics/brca-fact-sheet",
  },
} as const;

export function GeneConditionInfo({ gene }: GeneConditionInfoProps) {
  const information = geneInformation[gene as keyof typeof geneInformation];
  if (!information) return null;

  return (
    <Card className="border-slate-200/80 shadow-sm dark:border-slate-700/80">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-800 dark:text-indigo-300">Gene-level background · {gene}</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Associated conditions & care</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              This gives context about the gene; the condition shown is not a conclusion about the entered variant.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <InfoPanel title="Condition context" icon={<ShieldCheck className="h-4 w-4" />}>
            <h3 className="mb-2 text-base font-bold text-slate-900 dark:text-white">{information.condition}</h3>
            {information.overview}
          </InfoPanel>
          <InfoPanel title="How care is approached" icon={<HeartPulse className="h-4 w-4" />}>
            {information.care}
          </InfoPanel>
        </div>

        <a
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4 hover:text-sky-950 dark:text-sky-300 dark:hover:text-sky-100"
          href={information.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          {information.sourceLabel}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </Card>
  );
}

function InfoPanel({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/65 p-4 text-sm leading-relaxed text-slate-600 dark:border-slate-700/80 dark:bg-slate-900/45 dark:text-slate-300">
      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}
