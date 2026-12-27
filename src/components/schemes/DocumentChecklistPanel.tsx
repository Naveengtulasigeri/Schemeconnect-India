/**
 * SchemeConnect India - Smart Document Checklist Panel
 * Allows students to mark required documents as Available or Missing,
 * tracks preparation progress, and persists status to the backend database.
 */

import React from 'react';
import { CheckCircle2, AlertCircle, FileCheck2, ShieldCheck } from 'lucide-react';
import { Scheme } from '../../types/index.ts';
import { useSchemes } from '../../context/SchemeContext.tsx';

interface DocumentChecklistPanelProps {
  scheme: Scheme;
  compact?: boolean;
}

export const DocumentChecklistPanel: React.FC<DocumentChecklistPanelProps> = ({
  scheme,
  compact = false,
}) => {
  const { getDocumentStatus, toggleDocumentStatus, getSchemeDocumentProgress } = useSchemes();
  const progress = getSchemeDocumentProgress(scheme);

  return (
    <div className="space-y-3">
      {/* Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-blue-900 shrink-0" />
          <span className="text-xs font-bold text-slate-900">
            Document Preparation Progress
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
          <span
            className={`font-bold ${
              progress.percent === 100
                ? 'text-emerald-700'
                : progress.percent >= 50
                ? 'text-amber-700'
                : 'text-slate-700'
            }`}
          >
            {progress.available}/{progress.total} Available ({progress.percent}%)
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            progress.percent === 100
              ? 'bg-emerald-600'
              : progress.percent >= 50
              ? 'bg-blue-800'
              : 'bg-amber-500'
          }`}
          style={{ width: `${progress.percent}%` }}
        />
      </div>

      {progress.percent === 100 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>All required documents are marked Available. You are ready to apply on the official portal.</span>
        </div>
      )}

      {/* Checklist Items */}
      <div className={`space-y-2 ${compact ? '' : 'pt-1'}`}>
        {scheme.requiredDocuments.map((doc, idx) => {
          const status = getDocumentStatus(scheme.id, doc);
          const isAvailable = status === 'available';

          return (
            <div
              key={`${scheme.id}-doc-${idx}`}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border transition-colors ${
                isAvailable
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {isAvailable ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <span
                  className={`text-xs leading-relaxed ${
                    isAvailable ? 'text-slate-800 font-medium' : 'text-slate-700'
                  }`}
                >
                  {doc}
                </span>
              </div>

              {/* Explicit Available / Missing Segmented Buttons */}
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => toggleDocumentStatus(scheme.id, doc, 'available')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                    isAvailable
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  onClick={() => toggleDocumentStatus(scheme.id, doc, 'missing')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                    !isAvailable
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Missing
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
