/**
 * SchemeConnect India - Scheme Card Component
 * Supports catalog view, personalized match evaluation with Smart Eligibility Gap Analysis,
 * alternative scholarship suggestions, Compare toggle, Deadline status, Document readiness,
 * and Government Verification metadata.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Calendar,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  XCircle,
  HelpCircle,
  Building2,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  Share2,
  Scale,
  ShieldCheck,
  MessageSquare,
  FileCheck2,
  ArrowRight,
  RefreshCw,
  Search,
  Flag,
} from 'lucide-react';
import { Scheme, SchemeMatchResult, SocialCategory } from '../../types/index.ts';
import { useSchemes } from '../../context/SchemeContext.tsx';
import {
  getDeadlineInfo,
  formatDisplayDate,
  getGoogleDeadlineSearchUrl,
  getRelevantDepartmentLabel,
  getPrimaryMissingHint,
  safeExternalUrl,
} from '../../utils/eligibilityEngine.ts';

interface SchemeCardProps {
  scheme: Scheme;
  matchResult?: SchemeMatchResult;
  onViewDetails: (scheme: Scheme) => void;
  showMatchDetails?: boolean;
  userCategory?: SocialCategory | string;
  compactMode?: boolean;
}

export const SchemeCard: React.FC<SchemeCardProps> = ({
  scheme,
  matchResult,
  onViewDetails,
  userCategory,
  compactMode = false,
}) => {
  const {
    isSchemeSaved,
    toggleSaveScheme,
    applyOrTrackScheme,
    getApplicationBySchemeId,
    isSchemeInCompare,
    toggleCompareScheme,
    getSchemeDocumentProgress,
    getSchemeById,
    refreshSchemeDeadline,
    refreshingDeadlineIds,
    showToast,
  } = useSchemes();

  const isRefreshingDeadline = refreshingDeadlineIds.includes(scheme.id);

  // Always collapsed by default so pages are clean and scannable
  const [expandedReasons, setExpandedReasons] = useState(false);

  const isSaved = isSchemeSaved(scheme.id);
  const inCompare = isSchemeInCompare(scheme.id);
  const trackedApp = getApplicationBySchemeId(scheme.id);
  const docProgress = getSchemeDocumentProgress(scheme);
  const deadline = getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate);
  const isExpired = deadline.status === 'expired';
  const departmentLabel = getRelevantDepartmentLabel(scheme, userCategory);
  const primaryHint = getPrimaryMissingHint(matchResult);
  const reportInfoUrl = `/feedback?scheme=${encodeURIComponent(scheme.name)}&type=${encodeURIComponent('Wrong Deadline / Info')}`;
  const shortDeadlineBadge =
    deadline.status === 'expired'
      ? 'Closed'
      : deadline.status === 'closing_soon'
      ? 'Closing Soon'
      : deadline.status === 'upcoming'
      ? 'Opens Soon'
      : 'Open';

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/schemes?scheme=${encodeURIComponent(scheme.id)}`;
    if (navigator.share) {
      navigator
        .share({
          title: scheme.name,
          text: `Check out ${scheme.name} on SchemeConnect India: ${scheme.benefits}`,
          url: shareUrl,
        })
        .catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast('success', 'Scheme link copied to clipboard.'))
        .catch(() => showToast('info', `Share link: ${shareUrl}`));
    } else {
      showToast('info', `Share link: ${shareUrl}`);
    }
  };

  const handleAskAI = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prompt =
      matchResult?.matchStatus === 'not_eligible'
        ? `Why am I not eligible for "${scheme.name}" and what alternative scholarships can I apply for?`
        : `Explain eligibility, required documents, and application steps for "${scheme.name}".`;
    window.dispatchEvent(new CustomEvent('open-ai-assistant', { detail: { prompt } }));
  };

  if (compactMode) {
    return (
      <div
        className={`group w-full min-w-0 bg-white rounded-2xl border transition-all duration-150 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md ${
          matchResult?.matchStatus === 'likely_eligible'
            ? 'border-emerald-300'
            : matchResult?.matchStatus === 'potentially_eligible'
            ? 'border-amber-200'
            : 'border-slate-200'
        }`}
      >
        <div className="p-4 sm:p-5 space-y-3 min-w-0">
          {/* Scheme Title & Department + Match % */}
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 space-y-0.5 flex-1">
              <h3
                onClick={() => onViewDetails(scheme)}
                className="font-bold text-sm sm:text-[15px] text-slate-900 group-hover:text-blue-900 transition-colors cursor-pointer line-clamp-2 leading-snug"
              >
                {scheme.name}
              </h3>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 min-w-0">
                <Building2 className="w-3 h-3 shrink-0 text-slate-400" />
                <span className="truncate">{departmentLabel}</span>
              </p>
            </div>

            {matchResult && (
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-mono tabular-nums font-extrabold shrink-0 whitespace-nowrap border ${
                  matchResult.matchStatus === 'likely_eligible'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : matchResult.matchStatus === 'potentially_eligible'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {matchResult.matchScore}% match
              </span>
            )}
          </div>

          {/* 1-Line Benefit Highlight + Deadline Status Badge */}
          <div className="flex items-center justify-between gap-2 text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-200/70 min-w-0">
            <span className="font-bold text-slate-900 font-mono tabular-nums truncate">
              {scheme.financialAssistanceAmount || scheme.benefits}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 border ${
                deadline.status === 'expired'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : deadline.status === 'closing_soon'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {shortDeadlineBadge}
            </span>
          </div>

          {/* Single Plain-Language Missing Info / Status Line + Collapsible Toggle */}
          {matchResult && (
            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`flex items-center gap-1.5 min-w-0 font-medium ${
                    matchResult.matchStatus === 'likely_eligible'
                      ? 'text-emerald-800'
                      : matchResult.matchStatus === 'potentially_eligible'
                      ? 'text-amber-800'
                      : 'text-red-700'
                  }`}
                >
                  {matchResult.matchStatus === 'likely_eligible' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  ) : matchResult.matchStatus === 'potentially_eligible' ? (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                  )}
                  <span className="truncate">{primaryHint || 'Review eligibility criteria'}</span>
                </span>

                <button
                  type="button"
                  onClick={() => setExpandedReasons((prev) => !prev)}
                  className="text-[11px] font-bold text-blue-800 hover:text-blue-950 inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  <span>{expandedReasons ? 'Hide details' : 'See details'}</span>
                  {expandedReasons ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>

              {expandedReasons && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                  {matchResult.gapDetails && matchResult.gapDetails.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-slate-800">Needs Attention</p>
                      {matchResult.gapDetails.slice(0, 4).map((gap, idx) => (
                        <div key={idx} className="text-[11px] leading-relaxed text-slate-700">
                          <span className="font-bold text-slate-900">{gap.ruleName}:</span>{' '}
                          <span
                            className={
                              gap.severity === 'blocker' ? 'text-red-700 font-medium' : 'text-amber-800 font-medium'
                            }
                          >
                            {gap.explanation}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {matchResult.positiveReasons.length > 0 && (
                    <div className={matchResult.gapDetails?.length ? 'pt-2 border-t border-slate-200/80' : ''}>
                      <p className="font-bold text-emerald-800 mb-1">Matched Criteria</p>
                      <ul className="list-disc list-inside text-[11px] text-slate-700 space-y-0.5">
                        {matchResult.positiveReasons.slice(0, 3).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>Closes {formatDisplayDate(scheme.applicationClosingDate)}</span>
                    <Link
                      to={reportInfoUrl}
                      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-red-700 hover:underline"
                    >
                      <Flag className="w-3 h-3" />
                      <span>Report wrong info</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Action Footer: 2 Main Buttons + Small Icons */}
        <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onViewDetails(scheme)}
              className="flex-1 min-w-0 py-2 px-3 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors truncate"
            >
              View Details / Apply
            </button>

            <button
              type="button"
              onClick={() => toggleSaveScheme(scheme)}
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                isSaved
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompareScheme(scheme.id)}
              className={`p-1.5 rounded-lg transition-colors ${
                inCompare ? 'bg-blue-900 text-white' : 'text-slate-500 hover:text-blue-900 hover:bg-slate-200/70'
              }`}
              title={inCompare ? 'Remove from Compare' : 'Add to Compare'}
              aria-label="Compare scheme"
            >
              <Scale className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleAskAI}
              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 hover:bg-slate-200/70 transition-colors"
              title="Ask AI Assistant"
              aria-label="Ask AI Assistant"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
            <Link
              to={reportInfoUrl}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
              title="Report wrong info"
              aria-label="Report wrong info"
            >
              <Flag className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group w-full min-w-0 bg-white rounded-2xl border transition-all duration-150 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md ${
        matchResult?.matchStatus === 'likely_eligible'
          ? 'border-emerald-300'
          : matchResult?.matchStatus === 'potentially_eligible'
          ? 'border-amber-300'
          : matchResult?.matchStatus === 'not_eligible'
          ? 'border-slate-200'
          : 'border-slate-200 hover:border-blue-400'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="p-5 pb-3 space-y-2.5">
          {/* Clean Unboxed Metadata Kicker + Quick Actions */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <span
                className={
                  scheme.level === 'Central'
                    ? 'text-blue-900 font-bold'
                    : scheme.level === 'Private'
                    ? 'text-indigo-800 font-bold'
                    : 'text-emerald-800 font-bold'
                }
              >
                {scheme.level === 'Central'
                  ? 'Central Govt'
                  : scheme.level === 'Private'
                  ? scheme.organizationName || 'Private / CSR'
                  : `State: ${scheme.state || 'State'}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[160px]">{scheme.category}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => toggleCompareScheme(scheme.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                  inCompare
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-500 hover:text-blue-900 hover:bg-slate-100'
                }`}
                title={inCompare ? 'Remove from comparison' : 'Add to side-by-side comparison'}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{inCompare ? 'Comparing' : 'Compare'}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Share Scheme"
                aria-label="Share scheme"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toggleSaveScheme(scheme)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isSaved
                    ? 'text-amber-600 bg-amber-50'
                    : 'text-slate-400 hover:text-amber-600 hover:bg-slate-100'
                }`}
                title={isSaved ? 'Remove from Saved' : 'Save Scheme'}
                aria-label={isSaved ? 'Remove from saved' : 'Save scheme'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* Scheme Title */}
          <h3
            onClick={() => onViewDetails(scheme)}
            className="font-bold text-base text-slate-900 group-hover:text-blue-900 transition-colors cursor-pointer line-clamp-2 leading-snug"
          >
            {scheme.name}
          </h3>

          {/* Ministry & Verification Metadata */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 truncate max-w-full">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{departmentLabel}</span>
            </span>
          </div>

          {/* Match Status & Smart Gap Analyzer Strip */}
          {matchResult && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                {matchResult.matchStatus === 'likely_eligible' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Eligible</span>
                  </span>
                ) : matchResult.matchStatus === 'potentially_eligible' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Missing Requirements</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Not Eligible</span>
                  </span>
                )}

                <span
                  className={`text-xs font-mono tabular-nums font-bold ${
                    matchResult.matchScore >= 80
                      ? 'text-emerald-700'
                      : matchResult.matchScore >= 50
                      ? 'text-amber-700'
                      : 'text-slate-600'
                  }`}
                >
                  {matchResult.matchScore}% match
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedReasons(!expandedReasons)}
                  className="text-xs font-semibold text-blue-800 hover:text-blue-950 flex items-center gap-1 focus:outline-none"
                >
                  <span>
                    {expandedReasons
                      ? 'Hide gap analysis'
                      : matchResult.matchStatus === 'not_eligible'
                      ? 'See why not eligible & alternatives'
                      : 'View eligibility breakdown'}
                  </span>
                  {expandedReasons ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleAskAI}
                  className="text-[11px] font-semibold text-slate-600 hover:text-blue-900 flex items-center gap-1"
                  title="Ask AI Assistant in English or Kannada"
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Ask AI</span>
                </button>
              </div>

              {expandedReasons && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                  {/* Why Not Eligible / Gap Details */}
                  {matchResult.gapDetails && matchResult.gapDetails.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-red-800 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        <span>Eligibility Gap Analysis</span>
                      </p>
                      <div className="space-y-1.5">
                        {matchResult.gapDetails.slice(0, 3).map((gap, idx) => (
                          <div key={idx} className="text-[11px] leading-relaxed text-slate-700">
                            <span className="font-bold text-slate-900">{gap.ruleName}:</span>{' '}
                            <span className={gap.severity === 'blocker' ? 'text-red-700 font-medium' : 'text-amber-800 font-medium'}>
                              {gap.explanation}
                            </span>
                            <p className="text-slate-600 mt-0.5">{gap.howToResolve}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Satisfied Reasons */}
                  {matchResult.positiveReasons.length > 0 && (
                    <div className={matchResult.gapDetails?.length ? 'pt-2 border-t border-slate-200/80' : ''}>
                      <p className="font-bold text-emerald-800 mb-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Criteria Satisfied</span>
                      </p>
                      <ul className="list-disc list-inside text-[11px] text-slate-700 space-y-0.5">
                        {matchResult.positiveReasons.slice(0, 3).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Missing Info */}
                  {matchResult.missingOrUnverifiedInfo.length > 0 && (!matchResult.gapDetails || matchResult.gapDetails.length === 0) && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <p className="font-bold text-amber-800 mb-1 flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Missing / Needs Verification</span>
                      </p>
                      <ul className="list-disc list-inside text-[11px] text-slate-700 space-y-0.5">
                        {matchResult.missingOrUnverifiedInfo.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Suggested Alternative Scholarships */}
                  {matchResult.suggestedAlternatives && matchResult.suggestedAlternatives.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                      <p className="font-bold text-blue-900">Suggested Alternative Scholarships:</p>
                      <div className="space-y-1">
                        {matchResult.suggestedAlternatives.slice(0, 2).map((alt) => (
                          <button
                            key={alt.schemeId}
                            type="button"
                            onClick={() => {
                              const target = getSchemeById(alt.schemeId);
                              if (target) onViewDetails(target);
                            }}
                            className="w-full text-left p-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="block text-[11px] font-bold text-blue-950 truncate">
                                {alt.shortName || alt.schemeName}
                              </span>
                              <span className="block text-[10px] text-slate-600 truncate">
                                {alt.reason}
                              </span>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-blue-800 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Financial Benefit Highlight */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
            <div className="text-[11px] font-semibold text-slate-500">Benefit Highlight</div>
            <p className="text-xs font-bold text-slate-900 line-clamp-2 font-mono tabular-nums">
              {scheme.financialAssistanceAmount || scheme.benefits}
            </p>
          </div>

          {/* Clean Unboxed Metadata Row: Income Cap · Docs Ready · Verification */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 pt-0.5">
            <span className="font-mono tabular-nums">
              {scheme.eligibilityRules.maxFamilyIncome
                ? `Income ≤ ₹${scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')}`
                : 'No Income Cap'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <FileCheck2 className="w-3 h-3 text-blue-800" />
              {docProgress.available}/{docProgress.total} docs ready
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3 h-3" />
              Verified {scheme.lastVerifiedDate}
            </span>
            {scheme.deadlineVerifyFallback && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium">Verify on Portal</span>
              </>
            )}
          </div>
        </div>

        {/* Deadline Strip */}
        <div className="px-5 py-2.5 bg-slate-50/70 border-t border-slate-100 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 font-mono tabular-nums min-w-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                Closes{' '}
                <strong className="text-slate-800">{formatDisplayDate(scheme.applicationClosingDate)}</strong>
              </span>
              <button
                type="button"
                onClick={() => void refreshSchemeDeadline(scheme.id)}
                disabled={isRefreshingDeadline}
                title="Refresh live deadline from official portal"
                aria-label={`Refresh live deadline for ${scheme.name}`}
                className="p-1 rounded-md text-slate-400 hover:text-blue-900 hover:bg-slate-200/70 transition-colors disabled:opacity-60 shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingDeadline ? 'animate-spin text-blue-700' : ''}`} />
              </button>
            </div>

            <span
              className={`text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                deadline.status === 'expired'
                  ? 'text-red-700'
                  : deadline.status === 'closing_soon'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              <Clock className="w-3 h-3 shrink-0" />
              <span>{deadline.label}</span>
            </span>
          </div>
          {scheme.departmentDeadlines && scheme.departmentDeadlines.length > 0 && (
            <p className="text-[10px] text-slate-600 leading-snug">
              Dept-wise:{' '}
              {scheme.departmentDeadlines
                .slice(0, 3)
                .map((d) => `${d.department.replace(' Welfare', '')} (${formatDisplayDate(d.closingDate)})`)
                .join(' · ')}
              {scheme.departmentDeadlines.length > 3 ? ` +${scheme.departmentDeadlines.length - 3} more` : ''}
            </p>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-3.5 bg-white border-t border-slate-100 space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(scheme)}
            className="flex-1 py-2 px-2.5 rounded-xl border border-slate-300 hover:border-blue-900 hover:text-blue-900 font-bold text-xs text-slate-700 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Details & Docs</span>
          </button>

          <a
            href={safeExternalUrl(scheme.officialUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => applyOrTrackScheme(scheme, 'Applied Online')}
            className={`flex-1 py-2 px-2.5 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
              isExpired
                ? 'bg-slate-800 hover:bg-slate-900 text-white'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            <span>Apply Official</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          {trackedApp ? (
            <span
              className="py-2 px-2.5 rounded-xl bg-blue-50 text-blue-900 text-[11px] font-bold whitespace-nowrap shrink-0"
              title={`Application Stage: ${trackedApp.stage}`}
            >
              Tracked
            </span>
          ) : (
            <button
              type="button"
              onClick={() => applyOrTrackScheme(scheme, 'Bookmarked')}
              className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
              title="Track application progress in Student Dashboard"
            >
              Track
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <a
            href={getGoogleDeadlineSearchUrl(scheme.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-50/70 hover:bg-blue-100/80 text-blue-900 border border-blue-200/70 text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Search className="w-3 h-3 shrink-0" />
            <span>Check Latest Date</span>
            <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
          </a>

          <Link
            to={reportInfoUrl}
            className="py-1.5 px-2 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Report wrong deadline or scheme info"
          >
            <Flag className="w-3 h-3 shrink-0" />
            <span>Report wrong info</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
