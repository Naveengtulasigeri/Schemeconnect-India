/**
 * SchemeConnect India - Matching Results Page
 * Presents personalized evaluation outcomes classified into Likely Eligible,
 * Potentially Eligible, and Not Eligible with detailed rule justifications.
 */

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Filter,
  ArrowLeft,
  Printer,
  RotateCcw,
  Building2,
  Layers,
  Calendar,
  Clock,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { useEligibility } from '../context/EligibilityContext.tsx';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';
import { runEligibilityAssessment } from '../utils/eligibilityEngine.ts';

export const MatchingResultsPage: React.FC = () => {
  const { assessmentResult, formData, runAssessment } = useEligibility();
  const { schemes } = useSchemes();

  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'likely' | 'potential' | 'not_eligible'>('likely');
  const [levelFilter, setLevelFilter] = useState<'all' | 'Central' | 'State' | 'Private'>('all');
  const [categoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'score' | 'deadline'>('score');

  // Compute purely during render (never trigger setState inside render)
  const summary = useMemo(
    () => assessmentResult || runEligibilityAssessment(schemes, formData),
    [assessmentResult, schemes, formData]
  );

  const evaluatedProfile = summary.profileSnapshot || formData;

  // Filter schemes
  let filteredResults = summary.results.filter((res) => {
    if (activeTab === 'likely' && res.matchStatus !== 'likely_eligible') return false;
    if (activeTab === 'potential' && res.matchStatus !== 'potentially_eligible') return false;
    if (activeTab === 'not_eligible' && res.matchStatus !== 'not_eligible') return false;

    if (levelFilter !== 'all' && res.scheme.level !== levelFilter) return false;
    if (categoryFilter !== 'all' && res.scheme.category !== categoryFilter) return false;

    return true;
  });

  // Sorting
  filteredResults = [...filteredResults].sort((a, b) => {
    if (sortBy === 'score') {
      return b.matchScore - a.matchScore;
    }
    if (sortBy === 'deadline') {
      return (
        new Date(a.scheme.applicationClosingDate).getTime() -
        new Date(b.scheme.applicationClosingDate).getTime()
      );
    }
    return 0;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/checker"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-blue-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Edit Profile / Re-Evaluate</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition-colors"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              runAssessment(evaluatedProfile);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl border border-blue-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Refresh Matches</span>
          </button>
        </div>
      </div>

      {/* Results Assessment Summary Header */}
      <div className="bg-linear-to-r from-blue-950 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Personalized Evaluation Report
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Matching Schemes for {evaluatedProfile.fullName || 'Citizen'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            We evaluated your demographic, educational, and income parameters against all active Central & State
            government schemes.
          </p>
        </div>

        {/* 3 Outcome Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Likely Eligible */}
          <button
            type="button"
            onClick={() => setActiveTab('likely')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              activeTab === 'likely'
                ? 'bg-emerald-950/70 border-emerald-400 ring-2 ring-emerald-500/30'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Likely Eligible
              </span>
              <span className="text-2xl font-black text-white">{summary.likelyEligibleCount}</span>
            </div>
            <p className="text-[11px] text-emerald-100/70 mt-1 leading-normal">
              All mandatory eligibility conditions are satisfied. Proceed to apply.
            </p>
          </button>

          {/* Card 2: Potentially Eligible */}
          <button
            type="button"
            onClick={() => setActiveTab('potential')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              activeTab === 'potential'
                ? 'bg-amber-950/70 border-amber-400 ring-2 ring-amber-500/30'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Potentially Eligible
              </span>
              <span className="text-2xl font-black text-white">{summary.potentiallyEligibleCount}</span>
            </div>
            <p className="text-[11px] text-amber-100/70 mt-1 leading-normal">
              Basic conditions met; requires certificate or field verification.
            </p>
          </button>

          {/* Card 3: Not Eligible */}
          <button
            type="button"
            onClick={() => setActiveTab('not_eligible')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              activeTab === 'not_eligible'
                ? 'bg-slate-800 border-slate-400 ring-2 ring-slate-400/30'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-slate-400" />
                Not Eligible
              </span>
              <span className="text-2xl font-black text-white">{summary.notEligibleCount}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              One or more mandatory rules (income, age, occupation) did not match.
            </p>
          </button>
        </div>

        {/* Evaluated Profile Snippet Bar */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-y-1.5 gap-x-3">
            <span className="font-bold text-white">Evaluated Profile:</span>
            <span>
              {evaluatedProfile.age ? `${evaluatedProfile.age} yrs` : 'Age N/A'} · {evaluatedProfile.gender || 'Gender N/A'}
            </span>
            <span>·</span>
            <span>{evaluatedProfile.state || 'State N/A'}</span>
            <span>·</span>
            <span>{evaluatedProfile.category || 'Category N/A'}</span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              Income{' '}
              {evaluatedProfile.annualFamilyIncome !== undefined
                ? `₹${Number(evaluatedProfile.annualFamilyIncome).toLocaleString('en-IN')}/yr`
                : 'Not entered'}
            </span>
            {evaluatedProfile.currentCourse && (
              <>
                <span>·</span>
                <span>
                  {evaluatedProfile.currentCourse}
                  {evaluatedProfile.yearOfStudy ? ` (${evaluatedProfile.yearOfStudy})` : ''}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/compare"
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors whitespace-nowrap"
            >
              Compare Scholarships
            </Link>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('open-ai-assistant', {
                    detail: {
                      prompt:
                        'Explain my eligibility gaps and recommend the top 3 scholarships for my student profile.',
                    },
                  })
                )
              }
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap"
            >
              Ask AI (EN / ಕನ್ನಡ)
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Tab Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        {/* Status Tab Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('likely')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'likely'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Likely Eligible ({summary.likelyEligibleCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('potential')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'potential'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Potentially Eligible ({summary.potentiallyEligibleCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'all'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Evaluated ({summary.totalEvaluated})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('not_eligible')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'not_eligible'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Not Eligible ({summary.notEligibleCount})
          </button>
        </div>

        {/* Level and Sort Filters */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as any)}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
          >
            <option value="all">All Jurisdictions</option>
            <option value="Central">Central Govt Schemes</option>
            <option value="State">State Schemes Only</option>
            <option value="Private">Private / CSR Scholarships</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
          >
            <option value="score">Sort by Match Score</option>
            <option value="deadline">Sort by Deadline (Nearest)</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filteredResults.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-slate-200 space-y-3">
          <HelpCircle className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-bold text-lg text-slate-900">No schemes found in this filter view</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try switching tabs to view Potentially Eligible or Central Schemes, or re-run the assessment with updated
            profile inputs.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setLevelFilter('all');
            }}
            className="mt-2 px-4 py-2 rounded-xl bg-blue-900 text-white font-bold text-xs"
          >
            View All Evaluated Schemes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResults.map((result) => (
            <SchemeCard
              key={result.scheme.id}
              scheme={result.scheme}
              matchResult={result}
              showMatchDetails={true}
              onViewDetails={(s) => setSelectedScheme(s)}
            />
          ))}
        </div>
      )}

      {/* Mandatory Statutory Advisory Banner */}
      <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Important Notice on Eligibility Matching</p>
          <p className="leading-relaxed">
            The results displayed above represent automated rule-matching based strictly on the details you entered in the
            questionnaire. This report does not guarantee government approval or scholarship sanction. Official eligibility
            is determined by the respective government verification authorities based on certified documents, institutional
            approvals, and state allotment guidelines upon submitting through the official government portal.
          </p>
        </div>
      </div>

      {/* Modal Dossier */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={() => setSelectedScheme(null)}
      />
    </div>
  );
};
