"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Dna, ArrowLeft } from "lucide-react";
import { AnalysisResult } from "@/types/variant";
import { getLatestResult } from "@/lib/storage";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { VariantSummaryHeader } from "@/components/dashboard/VariantSummaryHeader";
import { VerdictBadge } from "@/components/dashboard/VerdictBadge";
import { ProbabilityGauge } from "@/components/dashboard/ProbabilityGauge";
import { ProteinSequenceChange } from "@/components/dashboard/ProteinSequenceChange";

export default function ResultsPage() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Read from localStorage safely after mount
    const latest = getLatestResult();
    setResult(latest);
    setLoading(false);
  }, []);

  // Loading Skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
      </div>
    );
  }

  // Empty State (no analysis has been performed yet)
  if (!result) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-5 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-[#059669] flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shadow-sm">
          <Dna className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            No Variant Analysis Found
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Enter a supported variant on the analysis form to view the model result.
          </p>
        </div>
        <Link href="/">
          <Button
            variant="primary"
            size="md"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Analyze a Variant
          </Button>
        </Link>
      </div>
    );
  }

  const { verdict, probability } = result;

  // Background tint based on verdict
  const heroTint =
    verdict === "Pathogenic"
      ? "bg-gradient-to-br from-red-50/80 via-white to-red-50/30 dark:from-red-950/20 dark:via-slate-900 dark:to-red-950/10 border-red-200 dark:border-red-900/60"
      : verdict === "Benign"
      ? "bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/30 dark:from-emerald-950/20 dark:via-slate-900 dark:to-emerald-950/10 border-emerald-200 dark:border-emerald-900/60"
      : "bg-gradient-to-br from-amber-50/80 via-white to-amber-50/30 dark:from-amber-950/20 dark:via-slate-900 dark:to-amber-950/10 border-amber-200 dark:border-amber-900/60";

  const verdictExplanation =
    verdict === "Benign"
      ? "Benign variants are generally considered unlikely to cause disease based on the available evidence for that specific change."
      : verdict === "Pathogenic"
      ? "Pathogenic variants have evidence linking the specific genetic change to disease."
      : "An uncertain classification means current evidence is not sufficient to determine whether the specific variant is disease-related.";

  return (
    <div className="space-y-7">
      {/* A) Variant Summary Header */}
      <section className="animate-fade-in stagger-1">
        <VariantSummaryHeader result={result} />
      </section>

      {/* B) Hero Risk Card (2 Columns) */}
      <section className="animate-fade-in stagger-2 print-avoid-break">
        <Card className={clsx("border shadow-sm p-6", heroTint)}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left Column: Verdict Badge & Clinical Summary */}
            <div className="md:col-span-7 space-y-4">
              <VerdictBadge verdict={verdict} probability={probability} />

              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {verdict}
                </h2>
                <div className="rounded-xl border border-slate-200/80 bg-white/55 p-4 dark:border-slate-700/80 dark:bg-slate-950/25">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">What does this label mean?</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {verdictExplanation}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Pathogenic-class score: {probability}%. The Random Forest score summarizes the model&apos;s output for this variant.
                </p>
              </div>

            </div>

            {/* Right Column: Probability Gauge */}
            <div className="md:col-span-5 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-slate-200/80 dark:border-slate-800/80 pt-4 md:pt-0">
              <ProbabilityGauge probability={probability} verdict={verdict} />
            </div>
          </div>
        </Card>
      </section>

      {/* C) Schematic of the submitted protein substitution */}
      <section className="animate-fade-in stagger-3 print-avoid-break">
        <ProteinSequenceChange result={result} />
      </section>

    </div>
  );
}
