/**
 * SchemeConnect India - Floating Scholarship Comparison Tray
 * Appears when students select 1 to 4 scholarships to compare side by side.
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scale, X, ArrowRight } from 'lucide-react';
import { useSchemes } from '../../context/SchemeContext.tsx';

export const CompareTray: React.FC = () => {
  const location = useLocation();
  const { compareIds, getSchemeById, toggleCompareScheme, clearCompare } = useSchemes();

  if (compareIds.length === 0 || location.pathname === '/compare') {
    return null;
  }

  const selectedSchemes = compareIds
    .map((id) => getSchemeById(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  if (selectedSchemes.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-20 sm:right-auto sm:left-6 z-30 max-w-2xl bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 no-print">
      <div className="flex items-center gap-2 shrink-0">
        <Scale className="w-4 h-4 text-amber-400" />
        <span className="text-xs font-bold whitespace-nowrap tabular-nums">
          Compare ({selectedSchemes.length}/4)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
        {selectedSchemes.map((s) => (
          <span
            key={s.id}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] text-slate-200 max-w-[150px]"
          >
            <span className="truncate">{s.shortName || s.name}</span>
            <button
              type="button"
              onClick={() => toggleCompareScheme(s.id)}
              className="text-slate-400 hover:text-white shrink-0"
              aria-label={`Remove ${s.name} from comparison`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={clearCompare}
          className="text-[11px] font-semibold text-slate-400 hover:text-white px-2 py-1 whitespace-nowrap"
        >
          Clear
        </button>
        <Link
          to="/compare"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap"
        >
          <span>Compare Table</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
