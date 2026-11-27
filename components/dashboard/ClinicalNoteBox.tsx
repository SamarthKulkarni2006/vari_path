import React from "react";
import { Info } from "lucide-react";
import { Disclaimer } from "@/components/ui/Disclaimer";

export interface ClinicalNoteBoxProps {
  clinicalNote: string;
}

export const ClinicalNoteBox: React.FC<ClinicalNoteBoxProps> = ({ clinicalNote }) => (
  <div className="space-y-4">
    <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs border-l-4 border-l-amber-500 space-y-3">
      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        <span>Research prototype limitation</span>
      </div>
      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        {clinicalNote}
      </p>
    </div>
    <Disclaimer />
  </div>
);
