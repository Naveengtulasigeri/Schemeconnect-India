/**
 * SchemeConnect India - Farmer Government Scheme Card
 * Displays verified department, benefits, eligibility summary, required documents,
 * application process preview, deadline status, official portal link, Apply Now,
 * Compare, Save Favourite, Application Status Tracker, Kannada support, and Ask AI.
 */

import React, { useState } from 'react';
import {
  ExternalLink,
  Calendar,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Building2,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  Scale,
  ShieldCheck,
  MessageSquare,
  FileCheck2,
  ClipboardList,
  Check,
} from 'lucide-react';
import { ApplicationStage, Scheme, SchemeMatchResult } from '../../types/index.ts';
import { useSchemes } from '../../context/SchemeContext.tsx';
import { getDeadlineInfo, safeExternalUrl } from '../../utils/eligibilityEngine.ts';

interface FarmerSchemeCardProps {
  scheme: Scheme;
  lang: 'en' | 'kn';
  matchResult?: SchemeMatchResult;
  onViewDetails: (scheme: Scheme) => void;
}

const APPLICATION_STAGES: ApplicationStage[] = [
  'Bookmarked',
  'Documents Prepared',
  'Applied Online',
  'Scrutiny / Verification',
  'Approved & Sanctioned',
  'Disbursed',
];

export const FarmerSchemeCard: React.FC<FarmerSchemeCardProps> = ({
  scheme,
  lang,
  matchResult,
  onViewDetails,
}) => {
  const {
    isSchemeSaved,
    toggleSaveScheme,
    applyOrTrackScheme,
    updateApplicationStage,
    getApplicationBySchemeId,
    isSchemeInCompare,
    toggleCompareScheme,
    getSchemeDocumentProgress,
  } = useSchemes();

  const [showMoreInfo, setShowMoreInfo] = useState(false);

  const isSaved = isSchemeSaved(scheme.id);
  const inCompare = isSchemeInCompare(scheme.id);
  const trackedApp = getApplicationBySchemeId(scheme.id);
  const docProgress = getSchemeDocumentProgress(scheme);
  const deadline = getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate);

  const title = lang === 'kn' && scheme.kannadaName ? scheme.kannadaName : scheme.name;
  const department =
    lang === 'kn' && scheme.kannadaDepartment ? scheme.kannadaDepartment : scheme.implementingMinistry;
  const benefitText =
    lang === 'kn' && scheme.kannadaBenefits
      ? scheme.kannadaBenefits
      : scheme.financialAssistanceAmount || scheme.benefits;
  const summaryText =
    lang === 'kn' && scheme.kannadaSummary ? scheme.kannadaSummary : scheme.description;

  const handleAskAI = () => {
    const prompt =
      lang === 'kn'
        ? `"${scheme.name}" ರೈತ ಯೋಜನೆಯ ಅರ್ಹತೆ, ಬೇಕಾದ ದಾಖಲೆಗಳು ಮತ್ತು ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನವನ್ನು ಕನ್ನಡದಲ್ಲಿ ಸರಳವಾಗಿ ವಿವರಿಸಿ.`
        : `Explain eligibility criteria, required documents, and step-by-step application process for "${scheme.name}".`;
    window.dispatchEvent(
      new CustomEvent('open-ai-assistant', {
        detail: {
          prompt,
          language: lang === 'kn' ? 'kn' : 'bilingual',
          context: 'farmer',
        },
      })
    );
  };

  // Build concise eligibility criteria summary line
  const rules = scheme.eligibilityRules;
  const eligibilitySummaryParts: string[] = [];
  if (rules.states && !rules.states.includes('All India')) {
    eligibilitySummaryParts.push(`${rules.states.join(', ')} farmers`);
  } else {
    eligibilitySummaryParts.push('All India farmers');
  }
  if (rules.minAge !== undefined || rules.maxAge !== undefined) {
    eligibilitySummaryParts.push(`Age ${rules.minAge ?? 18}–${rules.maxAge ?? 80} yrs`);
  }
  if (rules.landholdingMaxAcres !== undefined) {
    eligibilitySummaryParts.push(`Land ≤ ${rules.landholdingMaxAcres} ac`);
  }
  if (scheme.applicableCrops && scheme.applicableCrops.length > 0 && !scheme.applicableCrops.includes('All Crops')) {
    eligibilitySummaryParts.push(`Crops: ${scheme.applicableCrops.slice(0, 2).join(', ')}`);
  }

  return (
    <article
      className={`bg-white rounded-2xl border transition-all duration-150 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md ${
        matchResult?.matchStatus === 'likely_eligible'
          ? 'border-emerald-300'
          : matchResult?.matchStatus === 'potentially_eligible'
          ? 'border-amber-300'
          : 'border-slate-200 hover:border-emerald-400'
      }`}
    >
      <div className="p-5 space-y-3.5">
        {/* Top Metadata Line (Zero-Pill Clean Typography) + Actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span className={scheme.level === 'Central' ? 'text-blue-900 font-bold' : 'text-emerald-800 font-bold'}>
              {scheme.level === 'Central'
                ? lang === 'kn'
                  ? 'ಕೇಂದ್ರ ಸರ್ಕಾರ'
                  : 'Central Govt'
                : lang === 'kn'
                ? 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸರ್ಕಾರ'
                : `State: ${scheme.state || 'Karnataka'}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{scheme.subCategory || 'Agriculture'}</span>
            {scheme.isNewlyAnnounced && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-bold">
                  {lang === 'kn' ? 'ಹೊಸದಾಗಿ ಘೋಷಿತ' : 'Newly Updated'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompareScheme(scheme.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                inCompare
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:text-blue-900 hover:bg-slate-100'
              }`}
              title={inCompare ? 'Remove from comparison' : 'Compare farmer scheme'}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{inCompare ? (lang === 'kn' ? 'ಸೇರಿಸಲಾಗಿದೆ' : 'Comparing') : lang === 'kn' ? 'ಹೋಲಿಸಿ' : 'Compare'}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSaveScheme(scheme)}
              className={`p-1.5 rounded-lg transition-colors ${
                isSaved
                  ? 'text-amber-600 bg-amber-50'
                  : 'text-slate-400 hover:text-amber-600 hover:bg-slate-100'
              }`}
              title={isSaved ? 'Remove from favourites' : 'Save favourite scheme'}
              aria-label={isSaved ? 'Remove from favourites' : 'Save favourite scheme'}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Scheme Title & Department */}
        <div className="space-y-1">
          <h3
            onClick={() => onViewDetails(scheme)}
            className="font-bold text-base text-slate-900 hover:text-blue-900 transition-colors cursor-pointer leading-snug"
          >
            {title}
          </h3>
          {lang === 'kn' && scheme.kannadaName && (
            <p className="text-[11px] font-medium text-slate-500">{scheme.name}</p>
          )}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 pt-0.5">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{department}</span>
          </div>
        </div>

        {/* Farmer Eligibility Checker Match Feedback (when checker has run) */}
        {matchResult && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              {matchResult.matchStatus === 'likely_eligible' ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{lang === 'kn' ? 'ಪ್ರಾಥಮಿಕವಾಗಿ ಅರ್ಹರು (ಪರಿಶೀಲನೆಗೆ ಒಳಪಟ್ಟಿದೆ)' : 'May Be Eligible (Subject to Official Verification)'}</span>
                </span>
              ) : matchResult.matchStatus === 'potentially_eligible' ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{lang === 'kn' ? 'ಹೆಚ್ಚುವರಿ ಪರಿಶೀಲನೆ ಅಗತ್ಯ' : 'Check Specific Conditions'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-bold text-red-700">
                  <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{lang === 'kn' ? 'ಪ್ರಸ್ತುತ ಮಾನದಂಡ ಹೊಂದಾಣಿಕೆಯಾಗಿಲ್ಲ' : 'Criteria Not Met'}</span>
                </span>
              )}
              <span className="font-mono tabular-nums font-bold text-slate-700 shrink-0">
                {matchResult.matchScore}%
              </span>
            </div>

            {matchResult.unmetCriteria.length > 0 ? (
              <p className="text-[11px] text-red-700 leading-relaxed">
                {matchResult.unmetCriteria[0]}
              </p>
            ) : matchResult.missingOrUnverifiedInfo.length > 0 ? (
              <p className="text-[11px] text-amber-800 leading-relaxed">
                {matchResult.missingOrUnverifiedInfo[0]}
              </p>
            ) : (
              matchResult.positiveReasons.length > 0 && (
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  {matchResult.positiveReasons[0]}
                </p>
              )
            )}
          </div>
        )}

        {/* Benefits & Financial Assistance */}
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
          <div className="text-[11px] font-bold text-emerald-900">
            {lang === 'kn' ? 'ಪ್ರಯೋಜನ ಮತ್ತು ಆರ್ಥಿಕ ಸಹಾಯಧನ' : 'Benefits & Financial Assistance'}
          </div>
          <p className="text-xs font-bold text-slate-900 leading-relaxed">{benefitText}</p>
        </div>

        {/* Brief Summary */}
        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{summaryText}</p>

        {/* Eligibility Criteria, Required Documents & Application Process Summary */}
        <div className="space-y-2 pt-1 border-t border-slate-100 text-xs">
          <div>
            <span className="font-bold text-slate-800">
              {lang === 'kn' ? 'ಅರ್ಹತಾ ಮಾನದಂಡ: ' : 'Eligibility: '}
            </span>
            <span className="text-slate-600">{eligibilitySummaryParts.join(' · ')}</span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <FileCheck2 className="w-3.5 h-3.5 text-blue-800 shrink-0" />
              <span>
                {scheme.requiredDocuments.length} {lang === 'kn' ? 'ದಾಖಲೆಗಳು' : 'required docs'} ({docProgress.available}/{docProgress.total} {lang === 'kn' ? 'ಸಿದ್ಧ' : 'ready'})
              </span>
            </span>

            <button
              type="button"
              onClick={() => setShowMoreInfo(!showMoreInfo)}
              className="text-blue-800 hover:text-blue-950 font-bold inline-flex items-center gap-0.5 whitespace-nowrap"
            >
              <span>
                {showMoreInfo
                  ? lang === 'kn'
                    ? 'ಕಡಿಮೆ ತೋರಿಸಿ'
                    : 'Hide docs & steps'
                  : lang === 'kn'
                  ? 'ದಾಖಲೆ ಮತ್ತು ವಿಧಾನ ನೋಡಿ'
                  : 'Docs & apply steps'}
              </span>
              {showMoreInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showMoreInfo && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-[11px] text-slate-700">
              <div>
                <p className="font-bold text-slate-900 mb-1 flex items-center gap-1">
                  <ClipboardList className="w-3.5 h-3.5 text-blue-800" />
                  <span>{lang === 'kn' ? 'ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು' : 'Required Documents'}</span>
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {scheme.requiredDocuments.map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-slate-200/80">
                <p className="font-bold text-slate-900 mb-1">
                  {lang === 'kn' ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ' : 'Application Process'}
                </p>
                <ol className="list-decimal list-inside space-y-0.5">
                  {scheme.applicationProcedure.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Official Source & Verification Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'kn' ? 'ಪರಿಶೀಲಿಸಲಾಗಿದೆ' : 'Verified'} {scheme.lastVerifiedDate}
            </span>
          </span>
          <a
            href={safeExternalUrl(scheme.officialUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-800 hover:underline font-medium truncate max-w-[190px]"
            title={scheme.officialUrl}
          >
            {scheme.portalName}
          </a>
        </div>
      </div>

      {/* Bottom Deadline + Tracker + Action Buttons */}
      <div>
        <div className="px-5 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 font-mono tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {lang === 'kn' ? 'ಕೊನೆಯ ದಿನಾಂಕ: ' : 'Last Date: '}
              <strong className="text-slate-800">
                {new Date(scheme.applicationClosingDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </strong>
            </span>
          </div>

          <span
            className={`text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              deadline.status === 'closing_soon' ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            <Clock className="w-3 h-3 shrink-0" />
            <span>{deadline.label}</span>
          </span>
        </div>

        {/* Inline Tracked Status Strip (if farmer tracks this scheme) */}
        {trackedApp && (
          <div className="px-5 py-2 bg-blue-50/70 border-t border-blue-100 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-blue-950 flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-blue-700" />
              <span>{lang === 'kn' ? 'ಅರ್ಜಿ ಸ್ಥಿತಿ:' : 'Status:'}</span>
            </span>
            <select
              aria-label={`Application status for ${scheme.name}`}
              value={trackedApp.stage}
              onChange={(e) => updateApplicationStage(trackedApp.id, e.target.value as ApplicationStage)}
              className="text-[11px] font-bold text-blue-900 bg-white border border-blue-200 rounded-lg px-2 py-1 focus:outline-none"
            >
              {APPLICATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="p-4 bg-white border-t border-slate-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(scheme)}
            className="flex-1 min-w-[110px] py-2 px-3 rounded-xl border border-slate-300 hover:border-blue-900 hover:text-blue-900 font-bold text-xs text-slate-700 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{lang === 'kn' ? 'ಪೂರ್ಣ ವಿವರ' : 'Full Details'}</span>
          </button>

          <a
            href={safeExternalUrl(scheme.officialUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => applyOrTrackScheme(scheme, 'Applied Online')}
            className="flex-1 min-w-[115px] py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>{lang === 'kn' ? 'ಈಗ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply Now'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {!trackedApp && (
            <button
              type="button"
              onClick={() => applyOrTrackScheme(scheme, 'Bookmarked')}
              className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors whitespace-nowrap"
              title="Track application progress"
            >
              {lang === 'kn' ? 'ಟ್ರ್ಯಾಕ್' : 'Track'}
            </button>
          )}

          <button
            type="button"
            onClick={handleAskAI}
            className="py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold text-xs transition-colors flex items-center gap-1 whitespace-nowrap"
            title="Ask AI Assistant about this farmer scheme"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{lang === 'kn' ? 'AI ಕೇಳಿ' : 'Ask AI'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
