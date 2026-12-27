/**
 * SchemeConnect India - Scholarship & Scheme Comparison Page
 * Side-by-side comparison table of eligibility, benefits, income limits,
 * required documents readiness, deadlines, and official verification sources.
 */

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Plus,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ShieldCheck,
  FileCheck2,
  Trash2,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { useEligibility } from '../context/EligibilityContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import {
  evaluateSchemeEligibility,
  getDeadlineInfo,
  formatDisplayDate,
  safeExternalUrl,
} from '../utils/eligibilityEngine.ts';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';

export const CompareSchemesPage: React.FC = () => {
  const {
    schemes,
    compareIds,
    toggleCompareScheme,
    setCompareSchemes,
    clearCompare,
    getSchemeDocumentProgress,
    applyOrTrackScheme,
  } = useSchemes();
  const { formData } = useEligibility();
  const { user } = useAuth();

  const [selectedToAdd, setSelectedToAdd] = useState('');
  const [modalScheme, setModalScheme] = useState<Scheme | null>(null);

  const activeProfile = user?.profile || formData;

  const comparedSchemes = useMemo(
    () =>
      compareIds
        .map((id) => schemes.find((s) => s.id === id))
        .filter((s): s is Scheme => Boolean(s)),
    [compareIds, schemes]
  );

  const availableToAdd = useMemo(
    () => schemes.filter((s) => s.status === 'published' && !compareIds.includes(s.id)),
    [schemes, compareIds]
  );

  const evaluations = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateSchemeEligibility>> = {};
    for (const scheme of comparedSchemes) {
      map[scheme.id] = evaluateSchemeEligibility(scheme, activeProfile);
    }
    return map;
  }, [comparedSchemes, activeProfile]);

  const handleAddScheme = () => {
    if (!selectedToAdd) return;
    toggleCompareScheme(selectedToAdd);
    setSelectedToAdd('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
            <span>Student Tools</span>
            <span aria-hidden="true">/</span>
            <span className="text-blue-900 font-bold">Scholarship Comparison</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Compare Scholarships & Schemes Side-by-Side
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Evaluate eligibility criteria, financial benefits, annual income limits, document preparation readiness,
            and application deadlines across up to 4 scholarships.
          </p>
        </div>

        {/* Add Scheme Control */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedToAdd}
            onChange={(e) => setSelectedToAdd(e.target.value)}
            disabled={comparedSchemes.length >= 4}
            className="text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 max-w-[260px] disabled:opacity-50"
          >
            <option value="">
              {comparedSchemes.length >= 4 ? 'Max 4 schemes selected' : '+ Add scholarship to compare...'}
            </option>
            {availableToAdd.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName || s.name} ({s.level})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddScheme}
            disabled={!selectedToAdd || comparedSchemes.length >= 4}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
          {comparedSchemes.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {comparedSchemes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <Scale className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">No scholarships selected for comparison</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Choose scholarships from the dropdown above or click &ldquo;Compare&rdquo; on any scholarship card to
            compare benefits, income limits, documents, and deadlines side by side.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/scholarships"
              className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold"
            >
              Browse Scholarships
            </Link>
            <button
              type="button"
              onClick={() => {
                setCompareSchemes(['sch-post-matric-sc', 'sch-karnataka-ssp', 'sch-csss-merit']);
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold"
            >
              Load Sample Comparison
            </button>
          </div>
        </div>
      ) : (
        /* High-Density Side-by-Side Comparison Table */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="p-4 w-48 text-xs font-bold text-slate-500 align-top">
                    Comparison Criteria
                  </th>
                  {comparedSchemes.map((scheme) => (
                    <th key={scheme.id} className="p-4 align-top border-l border-slate-200 min-w-[230px]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="text-[11px] font-medium text-slate-500">
                            {scheme.level} · {scheme.state || 'All India'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setModalScheme(scheme)}
                            className="text-sm font-extrabold text-slate-900 hover:text-blue-900 text-left leading-snug"
                          >
                            {scheme.name}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompareScheme(scheme.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 shrink-0"
                          title="Remove from comparison"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 text-xs">
                {/* 1. Personalized Eligibility Status */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Your Eligibility</td>
                  {comparedSchemes.map((scheme) => {
                    const ev = evaluations[scheme.id];
                    return (
                      <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-1.5">
                        {ev.matchStatus === 'likely_eligible' ? (
                          <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Eligible ({ev.matchScore}%)</span>
                          </div>
                        ) : ev.matchStatus === 'potentially_eligible' ? (
                          <div className="flex items-center gap-1.5 font-bold text-amber-700">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>Potentially Eligible ({ev.matchScore}%)</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 font-bold text-red-700">
                            <XCircle className="w-4 h-4 shrink-0" />
                            <span>Not Eligible ({ev.matchScore}%)</span>
                          </div>
                        )}
                        {ev.unmetCriteria.length > 0 && (
                          <p className="text-[11px] text-red-700 leading-relaxed">
                            Gap: {ev.unmetCriteria[0]}
                          </p>
                        )}
                        {ev.unmetCriteria.length === 0 && ev.missingOrUnverifiedInfo.length > 0 && (
                          <p className="text-[11px] text-amber-800 leading-relaxed">
                            Missing: {ev.missingOrUnverifiedInfo[0]}
                          </p>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 2. Financial Benefits */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Financial Benefits</td>
                  {comparedSchemes.map((scheme) => (
                    <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-1">
                      <div className="font-bold text-blue-950 font-mono tabular-nums">
                        {scheme.financialAssistanceAmount || scheme.benefitType}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{scheme.benefits}</p>
                    </td>
                  ))}
                </tr>

                {/* 3. Annual Family Income Limit */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Income Limit</td>
                  {comparedSchemes.map((scheme) => (
                    <td key={scheme.id} className="p-4 border-l border-slate-200 align-top font-mono tabular-nums font-bold text-slate-900">
                      {scheme.eligibilityRules.maxFamilyIncome
                        ? `≤ ₹${scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')} / yr`
                        : 'No Income Cap'}
                    </td>
                  ))}
                </tr>

                {/* 4. Eligibility Criteria (Category, Education, Marks, Age) */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Eligibility Rules</td>
                  {comparedSchemes.map((scheme) => {
                    const r = scheme.eligibilityRules;
                    return (
                      <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-1.5 text-slate-700">
                        <div>
                          <span className="text-slate-500">Category:</span>{' '}
                          <strong className="text-slate-900">
                            {r.allowedCategories?.join(', ') || 'All Categories'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Education:</span>{' '}
                          <strong className="text-slate-900">
                            {r.educationLevels?.join(', ') || 'Any Level'}
                          </strong>
                        </div>
                        <div className="font-mono tabular-nums">
                          <span className="text-slate-500 font-sans">Min Marks:</span>{' '}
                          <strong className="text-slate-900">
                            {r.minAcademicPercentage ? `${r.minAcademicPercentage}%` : 'No Cutoff'}
                          </strong>
                        </div>
                        <div className="font-mono tabular-nums">
                          <span className="text-slate-500 font-sans">Age:</span>{' '}
                          <strong className="text-slate-900">
                            {r.minAge ?? 0}–{r.maxAge ?? 'Open'} yrs
                          </strong>
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* 5. Required Documents & Checklist Readiness */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Required Documents</td>
                  {comparedSchemes.map((scheme) => {
                    const progress = getSchemeDocumentProgress(scheme);
                    return (
                      <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-600 flex items-center gap-1">
                            <FileCheck2 className="w-3.5 h-3.5 text-blue-800" />
                            {scheme.requiredDocuments.length} docs
                          </span>
                          <span className="font-mono tabular-nums text-emerald-700">
                            {progress.available}/{progress.total} ready
                          </span>
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                          {scheme.requiredDocuments.map((doc, idx) => (
                            <li key={idx} className="leading-snug">
                              {doc}
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => setModalScheme(scheme)}
                          className="text-[11px] font-bold text-blue-900 hover:underline"
                        >
                          Update Checklist →
                        </button>
                      </td>
                    );
                  })}
                </tr>

                {/* 6. Application Deadlines */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Opening & Closing Dates</td>
                  {comparedSchemes.map((scheme) => {
                    const dl = getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate);
                    return (
                      <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-1 font-mono tabular-nums">
                        <div className="text-[11px] text-slate-500">
                          Opens:{' '}
                          <span className="text-slate-800 font-semibold">
                            {formatDisplayDate(scheme.applicationStartDate)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Closes:{' '}
                          <span className="text-slate-900 font-bold">
                            {formatDisplayDate(scheme.applicationClosingDate)}
                          </span>
                        </div>
                        <div
                          className={`text-[11px] font-sans font-bold pt-0.5 ${
                            dl.status === 'expired'
                              ? 'text-red-700'
                              : dl.status === 'closing_soon'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {dl.label}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* 7. Verification & Official Portal */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/60">Verification & Apply</td>
                  {comparedSchemes.map((scheme) => (
                    <td key={scheme.id} className="p-4 border-l border-slate-200 align-top space-y-2.5">
                      <div className="space-y-0.5 text-[11px]">
                        <div className="flex items-center gap-1 font-bold text-emerald-700">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {scheme.verificationStatus === 'verified' ? 'Verified Official Source' : 'Under Review'}
                          </span>
                        </div>
                        <div className="text-slate-500">
                          Last verified:{' '}
                          <span className="font-mono tabular-nums text-slate-700 font-semibold">
                            {scheme.lastVerifiedDate}
                          </span>
                        </div>
                        <div className="text-slate-500 truncate">{scheme.sourceOfInformation}</div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={safeExternalUrl(scheme.officialUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => applyOrTrackScheme(scheme, 'Applied Online')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] transition-colors whitespace-nowrap"
                        >
                          <span>Apply Official</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setModalScheme(scheme)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-[11px] whitespace-nowrap"
                        >
                          Full Dossier
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SchemeDetailModal scheme={modalScheme} onClose={() => setModalScheme(null)} />
    </div>
  );
};
