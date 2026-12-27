/**
 * SchemeConnect India - Scheme Details Modal
 * Comprehensive dossier with interactive Smart Document Checklist (persisted to backend),
 * Deadline Reminder setter, Compare toggle, Kannada/English AI Ask button, and Verified Government Source stamp.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Bookmark,
  Printer,
  Info,
  ListOrdered,
  Scale,
  Bell,
  BellOff,
  MessageSquare,
  Calendar,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Scheme } from '../../types/index.ts';
import { useSchemes } from '../../context/SchemeContext.tsx';
import { DocumentChecklistPanel } from './DocumentChecklistPanel.tsx';
import {
  getDeadlineInfo,
  formatDisplayDate,
  getGoogleDeadlineSearchUrl,
  safeExternalUrl,
} from '../../utils/eligibilityEngine.ts';

interface SchemeDetailModalProps {
  scheme: Scheme | null;
  onClose: () => void;
}

export const SchemeDetailModal: React.FC<SchemeDetailModalProps> = ({ scheme, onClose }) => {
  const {
    isSchemeSaved,
    toggleSaveScheme,
    applyOrTrackScheme,
    getApplicationBySchemeId,
    isSchemeInCompare,
    toggleCompareScheme,
    getReminderBySchemeId,
    setDeadlineReminder,
    removeDeadlineReminder,
    refreshSchemeDeadline,
    refreshingDeadlineIds,
  } = useSchemes();

  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});
  const [reminderDays, setReminderDays] = useState<number>(7);

  useEffect(() => {
    setCheckedCriteria({});
    setReminderDays(7);
  }, [scheme?.id]);

  useEffect(() => {
    if (!scheme) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [scheme, onClose]);

  if (!scheme) return null;

  const isSaved = isSchemeSaved(scheme.id);
  const inCompare = isSchemeInCompare(scheme.id);
  const trackedApp = getApplicationBySchemeId(scheme.id);
  const reminder = getReminderBySchemeId(scheme.id);
  const deadline = getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate);

  const toggleCriterion = (idx: number) => {
    setCheckedCriteria((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleAskAI = () => {
    const prompt = `Explain eligibility, required documents, and step-by-step application procedure for "${scheme.name}".`;
    window.dispatchEvent(new CustomEvent('open-ai-assistant', { detail: { prompt } }));
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Top Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/70">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="font-bold text-blue-900">
                {scheme.level === 'Central'
                  ? 'Central Government'
                  : scheme.level === 'Private'
                  ? `Private / CSR: ${scheme.organizationName || 'Foundation'}`
                  : `State: ${scheme.state}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{scheme.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {scheme.verificationStatus === 'verified' ? 'Verified Source' : 'Under Review'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {scheme.name}
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5 font-medium">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{scheme.implementingMinistry}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompareScheme(scheme.id)}
              className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                inCompare
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:text-blue-900 hover:bg-slate-200/60'
              }`}
              title={inCompare ? 'Remove from comparison' : 'Compare scholarship'}
            >
              <Scale className="w-4 h-4" />
              <span className="hidden sm:inline">{inCompare ? 'Comparing' : 'Compare'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
              title="Print Scheme Details"
              aria-label="Print scheme details"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleSaveScheme(scheme)}
              className={`p-2 rounded-xl transition-colors ${
                isSaved ? 'text-amber-600 bg-amber-50' : 'text-slate-500 hover:text-amber-600 hover:bg-slate-200/60'
              }`}
              title={isSaved ? 'Remove from Saved' : 'Save Scheme'}
              aria-label={isSaved ? 'Remove from saved' : 'Save scheme'}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-sm text-slate-700 leading-relaxed">
          {/* Benefit Highlight Banner */}
          <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-1.5">
            <div className="text-xs font-semibold text-amber-300">
              Financial Assistance & Key Benefits
            </div>
            <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-white">
              {scheme.financialAssistanceAmount || scheme.benefitType}
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{scheme.benefits}</p>
          </div>

          {/* Key Dates, Income & Verification Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 block font-medium">Opening Date</span>
              <strong className="text-slate-900 font-bold block mt-0.5 font-mono tabular-nums">
                {formatDisplayDate(scheme.applicationStartDate)}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-500 font-medium">Closing Date</span>
                <button
                  type="button"
                  onClick={() => void refreshSchemeDeadline(scheme.id)}
                  disabled={refreshingDeadlineIds.includes(scheme.id)}
                  title="Refresh live deadline"
                  aria-label="Refresh live deadline"
                  className="p-0.5 rounded text-slate-400 hover:text-blue-900 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshingDeadlineIds.includes(scheme.id) ? 'animate-spin text-blue-700' : ''}`} />
                </button>
              </div>
              <strong className="text-slate-900 font-bold block mt-0.5 font-mono tabular-nums">
                {formatDisplayDate(scheme.applicationClosingDate)}
              </strong>
              <span
                className={`text-[11px] font-bold block mt-0.5 ${
                  deadline.status === 'expired'
                    ? 'text-red-700'
                    : deadline.status === 'closing_soon'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {deadline.label}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 block font-medium">Income Ceiling</span>
              <strong className="text-slate-900 font-bold block mt-0.5 font-mono tabular-nums">
                {scheme.eligibilityRules.maxFamilyIncome
                  ? `≤ ₹${scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')}/yr`
                  : 'No Income Cap'}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 block font-medium">Last Verified</span>
              <strong className="text-emerald-700 font-bold block mt-0.5 font-mono tabular-nums">
                {formatDisplayDate(scheme.lastVerifiedDate)}
              </strong>
              {scheme.deadlineVerifyFallback && (
                <span className="text-[10px] font-semibold text-amber-700 block mt-0.5">Verify on Portal</span>
              )}
            </div>
          </div>

          {/* Department-Wise Deadlines (e.g. Karnataka SSP Post-Matric) */}
          {scheme.departmentDeadlines && scheme.departmentDeadlines.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Department-Wise 2026–27 Deadlines</span>
                </h4>
                <a
                  href={getGoogleDeadlineSearchUrl(scheme.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-blue-800 hover:underline inline-flex items-center gap-1"
                >
                  <Search className="w-3 h-3" />
                  <span>Verify Latest on Google</span>
                </a>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-amber-200/80 text-[11px] text-slate-600">
                      <th className="py-1.5 pr-3 font-semibold">Department</th>
                      <th className="py-1.5 pr-3 font-semibold">Closing Date</th>
                      <th className="py-1.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {scheme.departmentDeadlines.map((dept) => {
                      const dInfo = getDeadlineInfo(scheme.applicationStartDate, dept.closingDate);
                      return (
                        <tr key={dept.department}>
                          <td className="py-1.5 pr-3 font-semibold text-slate-800">{dept.department}</td>
                          <td className="py-1.5 pr-3 font-mono tabular-nums text-slate-700">
                            {formatDisplayDate(dept.closingDate)}
                          </td>
                          <td
                            className={`py-1.5 font-bold whitespace-nowrap ${
                              dInfo.status === 'expired'
                                ? 'text-red-700'
                                : dInfo.status === 'closing_soon'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {dInfo.label}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {scheme.deadlineNote && <p className="text-[11px] text-slate-600">{scheme.deadlineNote}</p>}
            </div>
          )}

          {/* Deadline Reminder Bar */}
          {deadline.status !== 'expired' && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-blue-950">
                <Calendar className="w-4 h-4 text-blue-800 shrink-0" />
                <div>
                  <strong className="block">Scholarship Deadline Reminder</strong>
                  <span className="text-[11px] text-blue-800">
                    {reminder
                      ? `Active reminder set for ${reminder.remindDaysBefore} day(s) before closing date.`
                      : 'Get notified before this scholarship application window closes.'}
                  </span>
                </div>
              </div>
              {reminder ? (
                <button
                  type="button"
                  onClick={() => removeDeadlineReminder(scheme.id)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-blue-300 text-blue-900 font-bold text-xs hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-colors flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center"
                >
                  <BellOff className="w-3.5 h-3.5" />
                  <span>Remove Reminder</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <select
                    value={reminderDays}
                    onChange={(e) => setReminderDays(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg border border-blue-300 bg-white text-xs font-semibold text-slate-800"
                  >
                    <option value={1}>1 day before</option>
                    <option value={3}>3 days before</option>
                    <option value={7}>7 days before</option>
                    <option value={14}>14 days before</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setDeadlineReminder(scheme, reminderDays)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Set Reminder</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Overview & Objective */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-900" />
              <span>Scheme Objective & Overview</span>
            </h3>
            <p className="text-slate-600 leading-relaxed">{scheme.description}</p>
            <p className="text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <strong>Official Objective:</strong> {scheme.objective}
            </p>
          </div>

          {/* Interactive Smart Document Checklist (Database Persisted) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200">
            <DocumentChecklistPanel scheme={scheme} />
          </div>

          {/* Interactive Eligibility Checklist */}
          <div className="space-y-2.5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Self-Eligibility Verification</span>
            </h3>
            <div className="space-y-1.5 border border-slate-200 rounded-2xl p-4 bg-white">
              {scheme.eligibilityRules.minAge !== undefined && (
                <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!checkedCriteria[1]}
                    onChange={() => toggleCriterion(1)}
                    className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300"
                  />
                  <span className="text-xs text-slate-700">
                    <strong>Age Criteria:</strong> Between {scheme.eligibilityRules.minAge} and{' '}
                    {scheme.eligibilityRules.maxAge || 'no limit'} years.
                  </span>
                </label>
              )}
              {scheme.eligibilityRules.allowedCategories && (
                <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!checkedCriteria[3]}
                    onChange={() => toggleCriterion(3)}
                    className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300"
                  />
                  <span className="text-xs text-slate-700">
                    <strong>Social Category:</strong> Belongs to{' '}
                    {scheme.eligibilityRules.allowedCategories.join(', ')}.
                  </span>
                </label>
              )}
              {scheme.eligibilityRules.maxFamilyIncome && (
                <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!checkedCriteria[4]}
                    onChange={() => toggleCriterion(4)}
                    className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300"
                  />
                  <span className="text-xs text-slate-700">
                    <strong>Income Ceiling:</strong> Annual family income does not exceed ₹
                    {scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')}.
                  </span>
                </label>
              )}
              {scheme.eligibilityRules.educationLevels && (
                <label className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!checkedCriteria[5]}
                    onChange={() => toggleCriterion(5)}
                    className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300"
                  />
                  <span className="text-xs text-slate-700">
                    <strong>Education Level:</strong> Enrolled in{' '}
                    {scheme.eligibilityRules.educationLevels.join(', ')}.
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Step-by-Step Application Procedure */}
          <div className="space-y-2.5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-emerald-700" />
              <span>How to Apply (Official Procedure)</span>
            </h3>
            <div className="space-y-2">
              {scheme.applicationProcedure.map((step, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200 text-xs"
                >
                  <div className="w-5 h-5 rounded-full bg-blue-900 text-white font-bold flex items-center justify-center shrink-0 text-[11px] font-mono">
                    {idx + 1}
                  </div>
                  <p className="text-slate-700 leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Government Scheme Verification Box */}
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1.5 text-emerald-950">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Verified Government / Official Reference</span>
              </div>
              <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-800">
                Last verified: {scheme.lastVerifiedDate}
              </span>
            </div>
            <p className="text-emerald-900 text-[11px] leading-relaxed">
              Source: <strong>{scheme.sourceOfInformation}</strong> · Official Application Portal:{' '}
              <a
                href={safeExternalUrl(scheme.officialUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold"
              >
                {scheme.officialUrl}
              </a>
              {scheme.infoUrl && (
                <>
                  {' · '}
                  <a
                    href={safeExternalUrl(scheme.infoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold"
                  >
                    Official Guidelines
                  </a>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAskAI}
              className="text-xs font-bold text-blue-900 hover:text-blue-950 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Ask AI in English / ಕನ್ನಡ</span>
            </button>
            <a
              href={getGoogleDeadlineSearchUrl(scheme.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-slate-700 hover:text-blue-900 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-blue-300 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Check Latest Date</span>
            </a>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {trackedApp ? (
              <div className="py-2.5 px-4 rounded-xl bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4 text-blue-700" />
                <span>Tracked: {trackedApp.stage}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => applyOrTrackScheme(scheme, 'Bookmarked')}
                className="py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors whitespace-nowrap"
              >
                Track Application
              </button>
            )}

            <a
              href={safeExternalUrl(scheme.officialUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => applyOrTrackScheme(scheme, 'Applied Online')}
              className="flex-1 sm:flex-initial py-2.5 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Apply Official</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
