"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowRight, Dna } from "lucide-react";
import { AnalysisResult } from "@/types/variant";
import { Card } from "@/components/ui/Card";
import { VariantImpactGuidance } from "@/components/dashboard/VariantImpactGuidance";

interface ProteinSequenceChangeProps {
  result: AnalysisResult;
}

interface ProteinSequenceResponse {
  gene: string;
  accession: string;
  sequence: string;
  error?: string;
}

interface ProteinSequenceLoadState {
  gene: string;
  record?: ProteinSequenceResponse;
  error?: string;
}

const FLANKING_RESIDUES = 10;

export function ProteinSequenceChange({ result }: ProteinSequenceChangeProps) {
  const { gene, wildType, mutant, position } = result.query;
  const [loadState, setLoadState] = useState<ProteinSequenceLoadState | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`/api/protein-sequence?gene=${encodeURIComponent(gene)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json() as ProteinSequenceResponse;
        if (!response.ok) throw new Error(data.error || "Could not load this protein sequence.");
        if (active) setLoadState({ gene, record: data });
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadState({
            gene,
            error: error instanceof Error ? error.message : "Could not load this protein sequence.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [gene]);

  const currentLoadState = loadState?.gene === gene ? loadState : null;
  const record = currentLoadState?.record ?? null;
  const loading = currentLoadState === null;
  const loadError = currentLoadState?.error ?? null;
  const residueIndex = position - 1;
  const start = record ? Math.max(0, residueIndex - FLANKING_RESIDUES) : 0;
  const end = record ? Math.min(record.sequence.length, residueIndex + FLANKING_RESIDUES + 1) : 0;
  const referenceResidue = record?.sequence[residueIndex];
  const referenceMatches = referenceResidue === wildType;
  const referenceWindow = record?.sequence.slice(start, end) ?? "";
  const alteredWindow = referenceMatches
    ? `${referenceWindow.slice(0, residueIndex - start)}${mutant}${referenceWindow.slice(residueIndex - start + 1)}`
    : "";

  return (
    <div className="space-y-5">
    <Card className="border-slate-200/80 shadow-sm dark:border-slate-700/80">
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky-800 dark:text-sky-300">
              <Dna className="h-4 w-4" />
              Sequence view
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Protein sequence change
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {gene} amino acids around residue {position}
            </p>
          </div>
          <div className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sm font-semibold text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
            {wildType}{position}{mutant}
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white/60 p-5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400" aria-live="polite">
            Loading the reference protein sequence…
          </div>
        ) : loadError || !record ? (
          <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            {loadError || "The reference protein sequence is unavailable."}
          </div>
        ) : !referenceResidue ? (
          <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            Position {position} is beyond the {record.gene} protein length of {record.sequence.length} residues.
          </div>
        ) : (
          <>
            {!referenceMatches && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                <p>
                  The FASTA reference has <strong>{referenceResidue}</strong> at position <strong>{position}</strong>, but the entered reference is <strong>{wildType}</strong>. Check the variant before interpreting the sequence view.
                </p>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center" aria-label={`Protein sequence window from residue ${start + 1} to ${end}`}>
              <SequenceTrack
                label={`Reference sequence · ${record.accession}`}
                sequence={referenceWindow}
                startPosition={start + 1}
                highlightedIndex={referenceMatches ? residueIndex - start : -1}
                variantResidue={referenceResidue}
                kind="reference"
              />
              {referenceMatches ? (
                <div className="flex items-center justify-center text-sky-700 dark:text-sky-300" aria-hidden="true">
                  <ArrowRight className="hidden h-5 w-5 md:block" />
                  <ArrowDown className="h-5 w-5 md:hidden" />
                </div>
              ) : (
                <div className="hidden md:block" aria-hidden="true" />
              )}
              {referenceMatches && (
                <SequenceTrack
                  label="Altered sequence · entered substitution"
                  sequence={alteredWindow}
                  startPosition={start + 1}
                  highlightedIndex={residueIndex - start}
                  variantResidue={mutant}
                  kind="altered"
                />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-medium text-slate-500 dark:text-slate-400" aria-label="Amino-acid color key">
              <span className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Residue groups</span>
              <ResidueLegend color="bg-sky-100 text-sky-800 ring-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-800" label="Hydrophobic" />
              <ResidueLegend color="bg-violet-100 text-violet-800 ring-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:ring-violet-800" label="Polar" />
              <ResidueLegend color="bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-800" label="Positive" />
              <ResidueLegend color="bg-rose-100 text-rose-800 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-800" label="Negative" />
              <ResidueLegend color="bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800" label="Special" />
            </div>
          </>
        )}
      </div>
    </Card>
    {!loading && record && referenceResidue && (
      <VariantImpactGuidance result={result} referenceMatches={referenceMatches} />
    )}
    </div>
  );
}

function SequenceTrack({
  label,
  sequence,
  startPosition,
  highlightedIndex,
  variantResidue,
  kind,
}: {
  label: string;
  sequence: string;
  startPosition: number;
  highlightedIndex: number;
  variantResidue: string;
  kind: "reference" | "altered";
}) {
  const endPosition = startPosition + sequence.length - 1;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white/65 p-4 dark:border-slate-700/80 dark:bg-slate-900/45">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Residues {startPosition}–{endPosition}
        </span>
      </div>
      <div
        className="rounded-xl border border-slate-100/90 bg-gradient-to-b from-white/70 to-sky-50/50 px-2 py-4 dark:border-slate-700/70 dark:from-slate-900/70 dark:to-sky-950/20 sm:px-3"
        role="img"
        aria-label={`${label}: ${sequence.split("").map((residue, index) => index === highlightedIndex ? `[${residue} at ${startPosition + index}]` : residue).join(" ")}`}
      >
        <div className="grid grid-cols-7 gap-x-1.5 gap-y-3 sm:grid-cols-11 sm:gap-x-2 lg:grid-cols-[repeat(21,minmax(0,1fr))]">
          {sequence.split("").map((residue, index) => {
            const highlighted = index === highlightedIndex;
            const groupTone = residueTone(residue);
            return (
              <div key={`${startPosition + index}-${residue}`} className="flex flex-col items-center gap-1">
                <span
                  className={`grid h-8 w-8 place-items-center rounded-xl font-mono text-sm font-bold ring-1 transition-transform sm:h-9 sm:w-9 ${highlighted
                    ? kind === "altered"
                      ? "z-10 scale-110 bg-gradient-to-br from-sky-500 to-blue-700 text-white ring-sky-300 shadow-[0_5px_18px_rgba(14,116,190,0.38)] dark:from-sky-400 dark:to-blue-600 dark:text-slate-950 dark:ring-sky-200"
                      : "z-10 scale-110 bg-gradient-to-br from-slate-700 to-slate-900 text-white ring-slate-400 shadow-[0_5px_18px_rgba(30,64,90,0.28)] dark:from-slate-200 dark:to-sky-100 dark:text-slate-950 dark:ring-white"
                    : `${groupTone} hover:-translate-y-0.5 hover:shadow-md`
                    }`}
                  title={`Residue ${startPosition + index}: ${residue}${highlighted ? " · variant position" : ""}`}
                >
                  {residue}
                </span>
                <span className={`text-[9px] tabular-nums ${highlighted ? "font-extrabold text-slate-800 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                  {startPosition + index}
                </span>
                {highlighted && <span className="whitespace-nowrap text-[8px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300">Variant</span>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 text-center text-[10px] text-slate-500 dark:text-slate-400">
        {kind === "reference" ? "Reference amino-acid sequence" : `At ${startPosition + highlightedIndex}: ${variantResidue} replaces the reference residue`}
      </div>
    </div>
  );
}

function residueTone(residue: string) {
  if ("RK".includes(residue)) return "bg-blue-100 text-blue-900 ring-blue-200 dark:bg-blue-950/80 dark:text-blue-200 dark:ring-blue-800";
  if ("DE".includes(residue)) return "bg-rose-100 text-rose-900 ring-rose-200 dark:bg-rose-950/80 dark:text-rose-200 dark:ring-rose-800";
  if ("NQSTCY".includes(residue)) return "bg-violet-100 text-violet-900 ring-violet-200 dark:bg-violet-950/80 dark:text-violet-200 dark:ring-violet-800";
  if ("GP".includes(residue)) return "bg-amber-100 text-amber-900 ring-amber-200 dark:bg-amber-950/80 dark:text-amber-200 dark:ring-amber-800";
  return "bg-sky-100 text-sky-900 ring-sky-200 dark:bg-sky-950/80 dark:text-sky-200 dark:ring-sky-800";
}

function ResidueLegend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded border ring-1 ring-inset ${color}`} aria-hidden="true" />
      {label}
    </span>
  );
}
