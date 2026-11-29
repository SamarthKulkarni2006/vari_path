import {
  AnalysisResult,
  FeatureContribution,
  RedFlag,
  VariantQuery,
  Verdict,
} from "@/types/variant";
import { buildHgvs, getAminoAcid } from "./aminoAcids";
import { getBlosum62 } from "./blosum62";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000")
).replace(/\/$/, "");

interface ModelPrediction {
  label: "benign" | "pathogenic";
  pathogenicScore: number;
  modelVersion: string;
}

function createId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `var-${Math.random().toString(36).slice(2, 11)}`;
}

function describeSubstitution(wildType: string, mutant: string) {
  const wt = getAminoAcid(wildType);
  const mut = getAminoAcid(mutant);
  if (!wt || !mut) {
    throw new Error("The wild-type and mutant values must be standard amino-acid codes.");
  }

  const blosum62Score = getBlosum62(wildType, mutant);
  const hydropathyDelta = +(mut.hydropathy - wt.hydropathy).toFixed(1);
  const molecularWeightDelta = +(mut.molecularWeight - wt.molecularWeight).toFixed(2);

  let chargeLabel = "No charge change";
  if (wt.charge !== mut.charge) {
    chargeLabel = `${wt.charge} to ${mut.charge}`;
  }

  let blosumLabel = "Tolerated substitution score";
  if (blosum62Score <= -3) blosumLabel = "Rare in aligned sequences";
  else if (blosum62Score < 0) blosumLabel = "Less frequent in aligned sequences";
  else if (blosum62Score >= 2) blosumLabel = "More frequent in aligned sequences";

  const absoluteHydropathyDelta = Math.abs(hydropathyDelta);
  let hydropathyLabel = "Small hydropathy difference";
  if (absoluteHydropathyDelta >= 3) hydropathyLabel = "Large hydropathy difference";
  else if (absoluteHydropathyDelta >= 1.5) hydropathyLabel = "Moderate hydropathy difference";

  const blosumSeverity: RedFlag["severity"] = blosum62Score <= -3
    ? "high"
    : blosum62Score < 0 ? "medium" : "low";
  const hydropathySeverity: RedFlag["severity"] = absoluteHydropathyDelta >= 3
    ? "high"
    : absoluteHydropathyDelta >= 1.5 ? "medium" : "low";
  const chargeSeverity: RedFlag["severity"] = wt.charge !== mut.charge ? "medium" : "low";

  const features = {
    blosum62Score,
    blosumLabel,
    hydropathyDelta,
    hydropathyLabel,
    chargeBefore: wt.charge,
    chargeAfter: mut.charge,
    chargeLabel,
    molecularWeightDelta,
  };

  const redFlags: RedFlag[] = [
    {
      title: "BLOSUM62 substitution score",
      value: `${blosum62Score > 0 ? "+" : ""}${blosum62Score}`,
      severity: blosumSeverity,
      description: "A sequence-alignment substitution score. This descriptor is not an explanation of the model output.",
    },
    {
      title: "Hydropathy difference",
      value: `${hydropathyDelta > 0 ? "+" : ""}${hydropathyDelta}`,
      severity: hydropathySeverity,
      description: "Difference between the two residues on the Kyte-Doolittle hydropathy scale.",
    },
    {
      title: "Charge difference",
      value: `${wt.charge} → ${mut.charge}`,
      severity: chargeSeverity,
      description: "Residue charge categories at approximately pH 7. These values are shown for context only.",
    },
  ];

  return { features, redFlags };
}

export async function analyzeVariant(query: VariantQuery): Promise<AnalysisResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "The prediction service is not reachable. Start the Python API in a second terminal, then try again."
    );
  }

  const body = await response.json().catch(() => null) as
    | ModelPrediction
    | { detail?: string }
    | null;
  if (!response.ok) {
    const detail = body && "detail" in body ? body.detail : undefined;
    throw new Error(detail || `Prediction request failed (${response.status}).`);
  }
  if (
    !body ||
    !("label" in body) ||
    !("pathogenicScore" in body) ||
    !("modelVersion" in body) ||
    !Number.isFinite(body.pathogenicScore) ||
    body.pathogenicScore < 0 ||
    body.pathogenicScore > 1
  ) {
    throw new Error("The prediction service returned an invalid response.");
  }

  const cleanQuery: VariantQuery = {
    gene: query.gene.trim().toUpperCase(),
    wildType: query.wildType.trim().toUpperCase(),
    mutant: query.mutant.trim().toUpperCase(),
    position: Number(query.position),
  };
  const { features, redFlags } = describeSubstitution(cleanQuery.wildType, cleanQuery.mutant);
  const verdict: Verdict = body.label === "pathogenic" ? "Pathogenic" : "Benign";
  const contributions: FeatureContribution[] = [];

  return {
    id: createId(),
    query: cleanQuery,
    hgvs: buildHgvs(cleanQuery.gene, cleanQuery.wildType, cleanQuery.position, cleanQuery.mutant),
    verdict,
    probability: +(body.pathogenicScore * 100).toFixed(1),
    features,
    redFlags,
    contributions,
    clinicalNote:
      "Academic research and learning prototype only. This model was trained on a selected ClinVar dataset and has not been clinically validated. Do not use this result to make healthcare decisions.",
    modelVersion: body.modelVersion,
    analyzedAt: new Date().toISOString(),
  };
}
