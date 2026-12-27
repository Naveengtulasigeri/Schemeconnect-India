/**
 * SchemeConnect India - Simplified Student Dashboard
 * Clean 5-item sidebar workspace combining Overview & Matches, Saved & Applied (with tabs),
 * Document Checklist, Student Profile (with Date of Birth), and localStorage Feedback.
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  FileCheck2,
  Bookmark,
  Sparkles,
  Clock,
  ExternalLink,
  AlertCircle,
  Building2,
  Edit3,
  History,
  LayoutDashboard,
  Bell,
  BellOff,
  FileCheck,
  MessageSquare,
  MessageSquarePlus,
  ShieldCheck,
  ArrowRight,
  Scale,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSchemes } from '../context/SchemeContext.tsx';
import { useEligibility } from '../context/EligibilityContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { DocumentChecklistPanel } from '../components/schemes/DocumentChecklistPanel.tsx';
import { FeedbackPanel } from '../components/feedback/FeedbackPanel.tsx';
import {
  runEligibilityAssessment,
  getDeadlineInfo,
  calculateAge,
  formatDisplayDate,
  safeExternalUrl,
} from '../utils/eligibilityEngine.ts';
import { INDIAN_STATES } from '../data/schemes.ts';
import {
  Scheme,
  ApplicationStage,
  SocialCategory,
  EducationLevel,
} from '../types/index.ts';

type DashboardSection =
  | 'overview'
  | 'saved_applied'
  | 'documents'
  | 'profile'
  | 'feedback';

type SavedAppliedTab = 'saved' | 'applications' | 'deadlines';

type RecommendationFilter = 'all_active' | 'ready' | 'quick_check';

const APPLICATION_STAGES: ApplicationStage[] = [
  'Bookmarked',
  'Documents Prepared',
  'Applied Online',
  'Scrutiny / Verification',
  'Approved & Sanctioned',
  'Disbursed',
  'Rejected',
];

function resolveRouteParams(tabParam: string | null): {
  section: DashboardSection;
  innerTab?: SavedAppliedTab;
  recFilter?: RecommendationFilter;
} {
  switch (tabParam) {
    case 'saved':
      return { section: 'saved_applied', innerTab: 'saved' };
    case 'applications':
      return { section: 'saved_applied', innerTab: 'applications' };
    case 'deadlines':
      return { section: 'saved_applied', innerTab: 'deadlines' };
    case 'saved_applied':
      return { section: 'saved_applied' };
    case 'gap_analyzer':
      return { section: 'overview', recFilter: 'quick_check' };
    case 'documents':
      return { section: 'documents' };
    case 'profile':
      return { section: 'profile' };
    case 'feedback':
      return { section: 'feedback' };
    case 'overview':
    default:
      return { section: 'overview' };
  }
}

export const UserDashboardPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialResolved = resolveRouteParams(searchParams.get('tab'));

  const { user, updateProfile } = useAuth();
  const {
    schemes,
    savedSchemes,
    applications,
    updateApplicationStage,
    deadlineReminders,
    setDeadlineReminder,
    removeDeadlineReminder,
    getSchemeDocumentProgress,
    compareIds,
    showToast,
  } = useSchemes();
  const { formData, updateFormFields, runAssessment } = useEligibility();

  const [activeSection, setActiveSection] = useState<DashboardSection>(initialResolved.section);
  const [savedAppliedTab, setSavedAppliedTab] = useState<SavedAppliedTab>(
    initialResolved.innerTab || 'saved'
  );
  const [recFilter, setRecFilter] = useState<RecommendationFilter>(
    initialResolved.recFilter || 'all_active'
  );
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [editingApplicationId, setEditingApplicationId] = useState<string | null>(null);
  const [stageNote, setStageNote] = useState('');
  const [selectedStage, setSelectedStage] = useState<ApplicationStage>('Applied Online');

  const recommendationsRef = useRef<HTMLDivElement>(null);
  const dobInputRef = useRef<HTMLInputElement>(null);

  // Document Checklist selected scheme
  const [checklistSchemeId, setChecklistSchemeId] = useState<string>('sch-karnataka-ssp');

  // Merged profile
  const activeProfile = useMemo(
    () => ({
      ...formData,
      ...(user?.profile || {}),
    }),
    [formData, user]
  );

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    dateOfBirth: activeProfile.dateOfBirth || '',
    state: activeProfile.state || 'Karnataka',
    category: (activeProfile.category || 'OBC') as SocialCategory,
    annualFamilyIncome: activeProfile.annualFamilyIncome ?? 180000,
    educationLevel: (activeProfile.educationLevel || 'Undergraduate (UG)') as EducationLevel,
    currentCourse: activeProfile.currentCourse || 'B.Tech Computer Science',
    yearOfStudy: activeProfile.yearOfStudy || '2nd Year',
    previousExamPercentage: activeProfile.previousExamPercentage ?? 84.5,
  });

  // Sync active section with URL ?tab=
  useEffect(() => {
    const resolved = resolveRouteParams(searchParams.get('tab'));
    setActiveSection(resolved.section);
    if (resolved.innerTab) {
      setSavedAppliedTab(resolved.innerTab);
    }
    if (resolved.recFilter) {
      setRecFilter(resolved.recFilter);
    }
  }, [searchParams]);

  // Keep profileDraft synced when switching profiles while not editing
  useEffect(() => {
    if (!isEditingProfile) {
      setProfileDraft({
        dateOfBirth: activeProfile.dateOfBirth || '',
        state: activeProfile.state || 'Karnataka',
        category: (activeProfile.category || 'OBC') as SocialCategory,
        annualFamilyIncome: activeProfile.annualFamilyIncome ?? 180000,
        educationLevel: (activeProfile.educationLevel || 'Undergraduate (UG)') as EducationLevel,
        currentCourse: activeProfile.currentCourse || 'B.Tech Computer Science',
        yearOfStudy: activeProfile.yearOfStudy || '2nd Year',
        previousExamPercentage: activeProfile.previousExamPercentage ?? 84.5,
      });
    }
  }, [activeProfile, isEditingProfile]);

  const computedAge = activeProfile.age ?? calculateAge(activeProfile.dateOfBirth);
  const hasDobOrAge = Boolean(activeProfile.dateOfBirth) || typeof computedAge === 'number';
  const displayName = user?.fullName || activeProfile.fullName || 'Citizen Visitor';

  // Live personalized assessment
  const liveAssessment = useMemo(
    () => runEligibilityAssessment(schemes, activeProfile),
    [schemes, activeProfile]
  );

  // Only active (non-ineligible) schemes so 1st-year-only scholarships stay out for 2nd-year+ students
  const activeMatches = useMemo(
    () => liveAssessment.results.filter((r) => r.matchStatus !== 'not_eligible'),
    [liveAssessment]
  );

  const visibleRecommendations = useMemo(() => {
    if (recFilter === 'ready') {
      return activeMatches.filter((r) => r.matchStatus === 'likely_eligible');
    }
    if (recFilter === 'quick_check') {
      return activeMatches.filter((r) => r.matchStatus === 'potentially_eligible');
    }
    return activeMatches;
  }, [activeMatches, recFilter]);

  // Schemes shown in Document Checklist selector
  const checklistCandidateSchemes = useMemo(() => {
    const idOrder = new Set<string>();
    savedSchemes.forEach((s) => idOrder.add(s.schemeId));
    applications.forEach((a) => idOrder.add(a.schemeId));
    activeMatches.forEach((r) => idOrder.add(r.scheme.id));
    schemes.filter((s) => s.category === 'Education & Scholarships').forEach((s) => idOrder.add(s.id));

    return Array.from(idOrder)
      .map((id) => schemes.find((s) => s.id === id))
      .filter((s): s is Scheme => Boolean(s));
  }, [savedSchemes, applications, activeMatches, schemes]);

  const activeChecklistScheme =
    schemes.find((s) => s.id === checklistSchemeId) || checklistCandidateSchemes[0];

  // Overall Document Readiness across saved/tracked or top matches
  const overallDocStats = useMemo(() => {
    const targetSchemes =
      savedSchemes.length > 0
        ? savedSchemes.map((s) => s.scheme)
        : activeMatches.slice(0, 3).map((r) => r.scheme);
    let total = 0;
    let available = 0;
    for (const s of targetSchemes) {
      const p = getSchemeDocumentProgress(s);
      total += p.total;
      available += p.available;
    }
    return {
      total,
      available,
      percent: total > 0 ? Math.round((available / total) * 100) : 0,
    };
  }, [savedSchemes, activeMatches, getSchemeDocumentProgress]);

  // Upcoming & Expired Deadlines list
  const deadlineItems = useMemo(() => {
    return schemes
      .filter((s) => s.status === 'published')
      .map((scheme) => ({
        scheme,
        deadline: getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate),
        reminder: deadlineReminders.find((r) => r.schemeId === scheme.id),
      }))
      .sort((a, b) => {
        if (a.deadline.status === 'expired' && b.deadline.status !== 'expired') return 1;
        if (a.deadline.status !== 'expired' && b.deadline.status === 'expired') return -1;
        return a.deadline.daysRemaining - b.deadline.daysRemaining;
      });
  }, [schemes, deadlineReminders]);

  const handleSelectSection = (sec: DashboardSection) => {
    setActiveSection(sec);
    setSearchParams({ tab: sec });
  };

  const handleJumpToProfileEdit = () => {
    setActiveSection('profile');
    setSearchParams({ tab: 'profile' });
    setIsEditingProfile(true);
    setTimeout(() => {
      dobInputRef.current?.focus();
    }, 80);
  };

  const handleFocusQuickCheck = () => {
    setRecFilter('quick_check');
    setTimeout(() => {
      recommendationsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleUpdateStage = (appId: string) => {
    updateApplicationStage(appId, selectedStage, stageNote);
    setEditingApplicationId(null);
    setStageNote('');
  };

  const handleSaveInlineProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (profileDraft.annualFamilyIncome < 0) {
      showToast('error', 'Annual family income cannot be negative.');
      return;
    }
    if (profileDraft.previousExamPercentage < 0 || profileDraft.previousExamPercentage > 100) {
      showToast('error', 'Exam percentage must be between 0 and 100.');
      return;
    }
    const derivedAge = profileDraft.dateOfBirth
      ? calculateAge(profileDraft.dateOfBirth)
      : undefined;

    const updatedFields = {
      ...profileDraft,
      age: derivedAge,
    };
    updateFormFields(updatedFields);
    if (user) {
      updateProfile(updatedFields);
    }
    runAssessment({ ...activeProfile, ...updatedFields });
    setIsEditingProfile(false);
    showToast('success', 'Profile saved — your matches have been refreshed.');
  };

  const handleOpenAI = () => {
    window.dispatchEvent(
      new CustomEvent('open-ai-assistant', {
        detail: {
          prompt:
            'Suggest the best scholarships for my profile and explain the documents I need in Kannada and English.',
        },
      })
    );
  };

  const savedAndAppliedCount = savedSchemes.length + applications.length;

  const sidebarItems: {
    key: DashboardSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    {
      key: 'saved_applied',
      label: 'Saved & Applied',
      icon: Bookmark,
      count: savedAndAppliedCount,
    },
    { key: 'documents', label: 'Documents', icon: FileCheck },
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'feedback', label: 'Feedback', icon: MessageSquarePlus },
  ];

  const activeSectionLabel =
    sidebarItems.find((i) => i.key === activeSection)?.label || 'Dashboard';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 overflow-x-clip">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT SIDEBAR — Simplified to 5 clear options */}
        <aside className="w-full lg:w-60 shrink-0 bg-white rounded-2xl border border-slate-200 p-4 space-y-4 lg:sticky lg:top-24">
          {/* Profile Chip */}
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-900 text-amber-300 flex items-center justify-center font-extrabold text-base shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">{displayName}</div>
              <div className="text-[11px] text-slate-500 truncate">
                {activeProfile.state || 'Karnataka'} · {activeProfile.category || 'OBC'}
              </div>
            </div>
          </div>

          {/* 5 Primary Navigation Items */}
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectSection(item.key)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 lg:w-full ${
                    isActive
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-300' : 'text-slate-500'}`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        isActive ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Single Clean AI Assistant Button at Bottom */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleOpenAI}
              className="w-full flex items-center justify-center lg:justify-start gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>AI Assistant (EN / ಕನ್ನಡ)</span>
            </button>
          </div>
        </aside>

        {/* MAIN WORKSPACE CONTENT */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Concise Welcome Banner */}
          <div className="bg-slate-900 rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="text-xs text-slate-300 font-medium">
                Student Dashboard /{' '}
                <span className="text-amber-300 font-bold">{activeSectionLabel}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                Welcome back, {displayName}
              </h1>
              <p className="text-xs text-slate-300 truncate">
                {activeProfile.currentCourse || activeProfile.educationLevel || 'Undergraduate'}
                {activeProfile.yearOfStudy ? ` · ${activeProfile.yearOfStudy}` : ''} ·{' '}
                {activeProfile.state || 'Karnataka'} ·{' '}
                <span className="font-mono tabular-nums text-white font-semibold">
                  ₹{Number(activeProfile.annualFamilyIncome || 0).toLocaleString('en-IN')}/yr
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/checker"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Run Eligibility Wizard</span>
              </Link>
              {compareIds.length > 0 && (
                <Link
                  to="/compare"
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/15 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Compare ({compareIds.length})</span>
                </Link>
              )}
            </div>
          </div>

          {/* SECTION 1: DASHBOARD OVERVIEW & MATCHES */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 3 Simple, Actionable Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Card 1: Ready to Apply */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-2 min-w-0">
                  <div>
                    <span className="text-xs font-semibold text-slate-500">Ready to Apply</span>
                    <div className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums mt-0.5">
                      {liveAssessment.likelyEligibleCount}
                    </div>
                  </div>
                  {liveAssessment.likelyEligibleCount === 0 ? (
                    <button
                      type="button"
                      onClick={handleJumpToProfileEdit}
                      className="text-left text-[11px] font-bold text-blue-900 hover:underline inline-flex items-center gap-1"
                    >
                      <span>
                        {!hasDobOrAge
                          ? 'Add Date of Birth to unlock matches'
                          : 'Complete profile to unlock matches'}
                      </span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRecFilter('ready');
                        recommendationsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="text-left text-[11px] font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                    >
                      <span>View ready schemes</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  )}
                </div>

                {/* Card 2: Need 1 Quick Check */}
                <button
                  type="button"
                  onClick={handleFocusQuickCheck}
                  className={`text-left p-4 rounded-2xl bg-white border transition-colors flex flex-col justify-between gap-2 min-w-0 ${
                    recFilter === 'quick_check'
                      ? 'border-amber-400 bg-amber-50/30'
                      : 'border-slate-200 hover:border-amber-300'
                  }`}
                >
                  <div>
                    <span className="text-xs font-semibold text-slate-500">Need 1 Quick Check</span>
                    <div className="text-2xl font-extrabold text-amber-700 font-mono tabular-nums mt-0.5">
                      {liveAssessment.potentiallyEligibleCount}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Waiting on 1 missing detail · Click to filter
                  </span>
                </button>

                {/* Card 3: Documents Ready (X / Y + progress bar) */}
                <button
                  type="button"
                  onClick={() => handleSelectSection('documents')}
                  className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 transition-colors flex flex-col justify-between gap-2 min-w-0"
                >
                  <div>
                    <span className="text-xs font-semibold text-slate-500">Documents Ready</span>
                    <div className="text-2xl font-extrabold text-blue-900 font-mono tabular-nums mt-0.5">
                      {overallDocStats.available} / {overallDocStats.total}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          overallDocStats.percent === 100 ? 'bg-emerald-600' : 'bg-blue-800'
                        }`}
                        style={{ width: `${overallDocStats.percent}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 block">Open checklist →</span>
                  </div>
                </button>
              </div>

              {/* Recommendations */}
              <div ref={recommendationsRef} className="space-y-4 scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Recommended Scholarships
                    </h2>
                    <p className="text-xs text-slate-500">
                      Showing schemes matching {activeProfile.state || 'Karnataka'},{' '}
                      {activeProfile.category || 'OBC'},{' '}
                      {activeProfile.yearOfStudy || 'your study year'}.
                    </p>
                  </div>

                  {/* Filter pills */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto overflow-x-auto">
                    {(
                      [
                        { id: 'all_active', label: `All (${activeMatches.length})` },
                        { id: 'ready', label: `Ready (${liveAssessment.likelyEligibleCount})` },
                        {
                          id: 'quick_check',
                          label: `Quick Check (${liveAssessment.potentiallyEligibleCount})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRecFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                          recFilter === f.id
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {recFilter === 'quick_check' && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <span>
                      Showing schemes paused for missing profile info.{' '}
                      {!hasDobOrAge && (
                        <button
                          type="button"
                          onClick={handleJumpToProfileEdit}
                          className="font-bold underline hover:text-amber-950"
                        >
                          Add Date of Birth →
                        </button>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRecFilter('all_active')}
                      className="font-bold whitespace-nowrap hover:underline"
                    >
                      Show all
                    </button>
                  </div>
                )}

                {visibleRecommendations.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
                    <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
                    <p className="text-sm font-bold text-slate-900">
                      {recFilter === 'ready' && !hasDobOrAge
                        ? 'Add your Date of Birth to unlock Ready to Apply matches'
                        : 'No scholarships in this filter right now'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {recFilter === 'ready'
                        ? 'Some schemes are waiting for your age or profile confirmation.'
                        : 'Try viewing all active matches or updating your profile.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {!hasDobOrAge && (
                        <button
                          type="button"
                          onClick={handleJumpToProfileEdit}
                          className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold"
                        >
                          Add Date of Birth
                        </button>
                      )}
                      {recFilter !== 'all_active' && (
                        <button
                          type="button"
                          onClick={() => setRecFilter('all_active')}
                          className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                        >
                          Show All Matches
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {visibleRecommendations.slice(0, 6).map((res) => (
                      <div key={res.scheme.id} className="min-w-0">
                        <SchemeCard
                          scheme={res.scheme}
                          matchResult={res}
                          userCategory={activeProfile.category}
                          compactMode={true}
                          onViewDetails={(s) => setSelectedScheme(s)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Applications Preview (only when user has tracked applications) */}
              {applications.length > 0 && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900">Active Applications</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSavedAppliedTab('applications');
                        handleSelectSection('saved_applied');
                      }}
                      className="text-xs font-bold text-blue-900 hover:underline whitespace-nowrap"
                    >
                      Manage in Saved & Applied →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {applications.slice(0, 3).map((app) => (
                      <div
                        key={app.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <strong className="text-slate-900 block truncate">
                            {app.scheme.name}
                          </strong>
                          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {app.applicationNumber || 'Tracked'} · Updated{' '}
                            {new Date(app.lastUpdatedDate).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <span className="font-bold text-blue-900 whitespace-nowrap">
                          {app.stage}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: SAVED & APPLIED (Combined Tabs) */}
          {activeSection === 'saved_applied' && (
            <div className="space-y-5">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Saved & Applied</h2>
                  <p className="text-xs text-slate-500">
                    Manage your bookmarked schemes, application status, and deadline alerts in one place.
                  </p>
                </div>

                {/* 3 Clean Inner Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto overflow-x-auto">
                  {(
                    [
                      { id: 'saved', label: `Saved (${savedSchemes.length})` },
                      { id: 'applications', label: `Applied (${applications.length})` },
                      { id: 'deadlines', label: `Deadlines (${deadlineItems.length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSavedAppliedTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        savedAppliedTab === t.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inner Tab 1: Saved Schemes */}
              {savedAppliedTab === 'saved' && (
                <div>
                  {savedSchemes.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
                      <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-sm font-bold text-slate-800">No saved schemes yet</p>
                      <p className="text-xs text-slate-500">
                        Click Save on any scholarship card to keep it handy here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      {savedSchemes.map((item) => (
                        <div key={item.id} className="space-y-1.5 min-w-0">
                          <SchemeCard
                            scheme={item.scheme}
                            userCategory={activeProfile.category}
                            compactMode={true}
                            onViewDetails={(s) => setSelectedScheme(s)}
                          />
                          {item.notes && (
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                              <strong>Note:</strong> {item.notes}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Inner Tab 2: Applied / Lifecycle Tracker */}
              {savedAppliedTab === 'applications' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-600">
                      Track progress from submission through verification and DBT disbursement.
                    </p>
                    <Link
                      to="/schemes"
                      className="text-xs font-bold text-blue-900 bg-blue-50 px-3 py-1.5 rounded-xl hover:bg-blue-100 whitespace-nowrap"
                    >
                      + Track Another Scheme
                    </Link>
                  </div>

                  {applications.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
                      <FileCheck2 className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-sm font-bold text-slate-800">
                        No applications currently tracked
                      </p>
                      <p className="text-xs text-slate-500">
                        Open any scheme details and click Track Application to monitor its stage.
                      </p>
                    </div>
                  ) : (
                    applications.map((app) => (
                      <div
                        key={app.id}
                        className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-blue-900">
                              {app.scheme.level} Scheme
                            </span>
                            <h3 className="font-extrabold text-base text-slate-900 mt-0.5">
                              {app.scheme.name}
                            </h3>
                            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <Building2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{app.scheme.portalName}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-bold text-blue-900 bg-blue-50 px-3 py-1 rounded-lg">
                              {app.stage}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingApplicationId(app.id);
                                setSelectedStage(app.stage);
                              }}
                              className="text-xs font-bold text-slate-600 hover:text-blue-900 border border-slate-200 px-3 py-1 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                            >
                              Update Stage
                            </button>
                          </div>
                        </div>

                        {editingApplicationId === app.id && (
                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  New Stage
                                </label>
                                <select
                                  value={selectedStage}
                                  onChange={(e) =>
                                    setSelectedStage(e.target.value as ApplicationStage)
                                  }
                                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                                >
                                  {APPLICATION_STAGES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Remarks / Note
                                </label>
                                <input
                                  type="text"
                                  value={stageNote}
                                  onChange={(e) => setStageNote(e.target.value)}
                                  placeholder="e.g. Forwarded by college nodal officer"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingApplicationId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStage(app.id)}
                                className="px-4 py-1.5 rounded-lg bg-blue-900 text-white font-bold"
                              >
                                Save Update
                              </button>
                            </div>
                          </div>
                        )}

                        <div>
                          <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5 text-slate-400" />
                            <span>Status Milestones</span>
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            {[
                              'Applied Online',
                              'Scrutiny / Verification',
                              'Approved & Sanctioned',
                              'Disbursed',
                            ].map((stageName, idx) => {
                              const isReached =
                                app.timeline.some((t) => t.stage === stageName) ||
                                app.stage === stageName;
                              return (
                                <div
                                  key={idx}
                                  className={`p-2.5 rounded-xl border text-center ${
                                    isReached
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                                      : 'bg-slate-50 border-slate-200 text-slate-400 font-medium'
                                  }`}
                                >
                                  <div className="text-[10px] mb-0.5">Step {idx + 1}</div>
                                  <div className="truncate">{stageName}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Inner Tab 3: Deadline Tracker */}
              {savedAppliedTab === 'deadlines' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-xs text-slate-600">
                      Upcoming deadlines sorted soonest first, with expired cycles clearly marked.
                    </p>
                    <Link
                      to="/deadlines"
                      className="text-xs font-bold text-blue-900 hover:underline whitespace-nowrap"
                    >
                      Open Full Deadline Calendar →
                    </Link>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {deadlineItems.map(({ scheme, deadline, reminder }) => {
                      const isExpired = deadline.status === 'expired';
                      return (
                        <div
                          key={scheme.id}
                          className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                            isExpired ? 'bg-slate-50/50' : 'hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedScheme(scheme)}
                              className="font-bold text-slate-900 hover:text-blue-900 text-left block truncate max-w-md"
                            >
                              {scheme.name}
                            </button>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums flex flex-wrap items-center gap-x-2">
                              <span>Opens: {formatDisplayDate(scheme.applicationStartDate)}</span>
                              <span>·</span>
                              <span className="font-bold text-slate-800">
                                Closes: {formatDisplayDate(scheme.applicationClosingDate)}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-sans font-medium">
                                <ShieldCheck className="w-3 h-3" />
                                Verified {formatDisplayDate(scheme.lastVerifiedDate)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`font-bold flex items-center gap-1 whitespace-nowrap ${
                                deadline.status === 'expired'
                                  ? 'text-red-700'
                                  : deadline.status === 'closing_soon'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{deadline.label}</span>
                            </span>

                            {!isExpired &&
                              (reminder ? (
                                <button
                                  type="button"
                                  onClick={() => removeDeadlineReminder(scheme.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-900 hover:bg-red-50 hover:text-red-700 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap"
                                  title="Remove reminder"
                                >
                                  <BellOff className="w-3.5 h-3.5" />
                                  <span>{reminder.remindDaysBefore}d Alert On</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeadlineReminder(scheme, 7)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:border-blue-900 text-slate-700 hover:text-blue-900 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap"
                                >
                                  <Bell className="w-3.5 h-3.5" />
                                  <span>Remind 7d</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: DOCUMENTS CHECKLIST */}
          {activeSection === 'documents' && (
            <div className="space-y-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">Document Checklist</h2>
                    <p className="text-xs text-slate-500">
                      Tick off each required document as you gather it. Progress is saved automatically.
                    </p>
                  </div>
                  <div className="min-w-[160px] space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500">Ready</span>
                      <strong className="font-extrabold text-blue-900">
                        {overallDocStats.available} / {overallDocStats.total}
                      </strong>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          overallDocStats.percent === 100 ? 'bg-emerald-600' : 'bg-blue-800'
                        }`}
                        style={{ width: `${overallDocStats.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Scheme Picker Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                  {checklistCandidateSchemes.slice(0, 6).map((s) => {
                    const prog = getSchemeDocumentProgress(s);
                    const isSelected = activeChecklistScheme?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setChecklistSchemeId(s.id)}
                        className={`text-left p-3 rounded-xl border transition-colors space-y-1.5 ${
                          isSelected
                            ? 'bg-blue-50 border-blue-900'
                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {s.shortName || s.name}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span className="text-slate-500">
                            {prog.available} / {prog.total} ready
                          </span>
                          <span
                            className={`font-bold ${
                              prog.percent === 100 ? 'text-emerald-700' : 'text-blue-900'
                            }`}
                          >
                            {prog.percent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              prog.percent === 100 ? 'bg-emerald-600' : 'bg-blue-800'
                            }`}
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeChecklistScheme && (
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {activeChecklistScheme.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Portal: {activeChecklistScheme.portalName} · Last verified{' '}
                        {formatDisplayDate(activeChecklistScheme.lastVerifiedDate)}
                      </p>
                    </div>
                    <a
                      href={safeExternalUrl(activeChecklistScheme.officialUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap self-start sm:self-center"
                    >
                      <span>Open Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <DocumentChecklistPanel scheme={activeChecklistScheme} />
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: STUDENT PROFILE (with Date of Birth) */}
          {activeSection === 'profile' && (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Your Profile</h2>
                  <p className="text-xs text-slate-500">
                    Add missing details like Date of Birth to unlock accurate scholarship matches.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditingProfile ? 'Cancel Edit' : 'Quick Edit'}</span>
                  </button>
                  <Link
                    to="/checker"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-950"
                  >
                    <span>Full Wizard</span>
                  </Link>
                </div>
              </div>

              {!hasDobOrAge && !isEditingProfile && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
                  <span>
                    <strong>Missing Date of Birth:</strong> Add it so we can automatically confirm age-based eligibility.
                  </span>
                  <button
                    type="button"
                    onClick={handleJumpToProfileEdit}
                    className="font-bold text-blue-900 hover:underline whitespace-nowrap self-start sm:self-auto"
                  >
                    Add Date of Birth →
                  </button>
                </div>
              )}

              {isEditingProfile ? (
                <form
                  onSubmit={handleSaveInlineProfile}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
                >
                  <div>
                    <label
                      htmlFor="profile-dob"
                      className="block font-bold text-slate-700 mb-1"
                    >
                      Date of Birth
                    </label>
                    <input
                      id="profile-dob"
                      ref={dobInputRef}
                      type="date"
                      value={profileDraft.dateOfBirth}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, dateOfBirth: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono tabular-nums"
                    />
                    {profileDraft.dateOfBirth && (
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Calculated age: {calculateAge(profileDraft.dateOfBirth)} years
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Home State</label>
                    <select
                      value={profileDraft.state}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, state: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      {INDIAN_STATES.filter((s) => s !== 'All India').map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category</label>
                    <select
                      value={profileDraft.category}
                      onChange={(e) =>
                        setProfileDraft({
                          ...profileDraft,
                          category: e.target.value as SocialCategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      {(
                        ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority'] as SocialCategory[]
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Annual Family Income (INR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={profileDraft.annualFamilyIncome}
                      onChange={(e) =>
                        setProfileDraft({
                          ...profileDraft,
                          annualFamilyIncome: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Previous Exam Percentage (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={profileDraft.previousExamPercentage}
                      onChange={(e) =>
                        setProfileDraft({
                          ...profileDraft,
                          previousExamPercentage: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Course / Stream</label>
                    <input
                      type="text"
                      value={profileDraft.currentCourse}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, currentCourse: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      placeholder="e.g. B.Tech Computer Science, MBBS, Diploma"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Year of Study</label>
                    <select
                      value={profileDraft.yearOfStudy}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, yearOfStudy: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year / Final Year">4th Year / Final Year</option>
                      <option value="Postgraduate Year 1">Postgraduate Year 1</option>
                      <option value="Postgraduate Year 2">Postgraduate Year 2</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 rounded-xl border border-slate-300 font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold"
                    >
                      Save & Update Matches
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Full Name</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block">
                      {displayName}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Date of Birth / Age</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block font-mono tabular-nums">
                      {activeProfile.dateOfBirth
                        ? `${formatDisplayDate(activeProfile.dateOfBirth)}${
                            typeof computedAge === 'number' ? ` (${computedAge} yrs)` : ''
                          }`
                        : typeof computedAge === 'number'
                        ? `${computedAge} yrs`
                        : 'Not added yet'}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">State & District</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block">
                      {activeProfile.state || 'Karnataka'} ({activeProfile.district || 'Not set'})
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Social Category</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block">
                      {activeProfile.category || 'OBC'}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Annual Family Income</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block font-mono tabular-nums">
                      ₹{Number(activeProfile.annualFamilyIncome || 0).toLocaleString('en-IN')}/year
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Course & Year</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block">
                      {activeProfile.currentCourse || activeProfile.educationLevel || 'Undergraduate'}
                      {activeProfile.yearOfStudy ? ` (${activeProfile.yearOfStudy})` : ''}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Previous Exam Score</span>
                    <strong className="text-slate-900 text-sm mt-0.5 block font-mono tabular-nums">
                      {activeProfile.previousExamPercentage ?? 'Not set'}%
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: FEEDBACK (Saved locally in localStorage) */}
          {activeSection === 'feedback' && <FeedbackPanel compactHeader={true} />}
        </div>
      </div>

      <SchemeDetailModal scheme={selectedScheme} onClose={() => setSelectedScheme(null)} />
    </div>
  );
};
