/**
 * SchemeConnect India - Dedicated Farmers Government Schemes Hub
 * Visually consistent with ScholarshipsPage while providing verified Central & State farmer schemes,
 * Smart Farmer Eligibility Checker, multi-category smart filters, Newly Announced showcase,
 * Kannada language toggle, scheme comparison, favourites, application tracking, and Farmer AI Assistant.
 */

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Search,
  Languages,
  MessageSquare,
  Scale,
  Bookmark,
  ShieldCheck,
  ExternalLink,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ArrowRight,
  SlidersHorizontal,
  Bell,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import {
  FarmerBenefitTag,
  FarmerEligibilityInput,
  Scheme,
  SchemeMatchResult,
} from '../types/index.ts';
import {
  evaluateFarmerSchemes,
  getDeadlineInfo,
  safeExternalUrl,
} from '../utils/eligibilityEngine.ts';
import { FarmerEligibilityChecker } from '../components/farmers/FarmerEligibilityChecker.tsx';
import { FarmerSchemeCard } from '../components/farmers/FarmerSchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';

type FarmerFilterKey =
  | 'all'
  | 'central'
  | 'karnataka'
  | FarmerBenefitTag
  | 'newly_announced'
  | 'saved';

export const FarmersSchemesPage: React.FC = () => {
  const { schemes, savedSchemes, applications, compareIds, showToast } = useSchemes();

  const [lang, setLang] = useState<'en' | 'kn'>('en');
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FarmerFilterKey>('all');
  const [showChecker, setShowChecker] = useState(true);
  const [farmerInput, setFarmerInput] = useState<FarmerEligibilityInput | null>(null);
  const [eligibilityResults, setEligibilityResults] = useState<SchemeMatchResult[] | null>(null);

  // Strictly active & non-expired Farmer Government Schemes (never show expired schemes as active)
  const activeFarmerSchemes = useMemo(() => {
    return schemes.filter((s) => {
      if (s.category !== 'Farmer Welfare & Agriculture') return false;
      if (s.status !== 'published') return false;
      const deadline = getDeadlineInfo(s.applicationStartDate, s.applicationClosingDate);
      return deadline.status !== 'expired';
    });
  }, [schemes]);

  const newlyAnnouncedSchemes = useMemo(() => {
    return activeFarmerSchemes.filter((s) => s.isNewlyAnnounced);
  }, [activeFarmerSchemes]);

  const savedFarmerIds = useMemo(() => {
    return new Set(savedSchemes.map((s) => s.schemeId));
  }, [savedSchemes]);

  const trackedFarmerApps = useMemo(() => {
    const farmerIds = new Set(activeFarmerSchemes.map((s) => s.id));
    return applications.filter((a) => farmerIds.has(a.schemeId));
  }, [applications, activeFarmerSchemes]);

  const matchMap = useMemo(() => {
    const map = new Map<string, SchemeMatchResult>();
    if (eligibilityResults) {
      for (const r of eligibilityResults) {
        map.set(r.scheme.id, r);
      }
    }
    return map;
  }, [eligibilityResults]);

  const handleCheckerSubmit = (input: FarmerEligibilityInput) => {
    const results = evaluateFarmerSchemes(activeFarmerSchemes, input);
    setFarmerInput(input);
    setEligibilityResults(results);
    const likelyCount = results.filter((r) => r.matchStatus === 'likely_eligible').length;
    showToast(
      'success',
      lang === 'kn'
        ? `${input.farmerName} ಅವರಿಗೆ ${likelyCount} ಸಂಭಾವ್ಯ ಅರ್ಹ ರೈತ ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿವೆ.`
        : `Found ${likelyCount} likely eligible farmer schemes for ${input.farmerName}.`
    );
  };

  const handleCheckerReset = () => {
    setFarmerInput(null);
    setEligibilityResults(null);
  };

  const handleOpenFarmerAI = () => {
    window.dispatchEvent(
      new CustomEvent('open-ai-assistant', {
        detail: {
          language: lang === 'kn' ? 'kn' : 'bilingual',
          context: 'farmer',
        },
      })
    );
  };

  // Apply smart search + category filter + eligibility ranking
  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = activeFarmerSchemes.filter((s) => {
      if (activeFilter === 'central' && s.level !== 'Central') return false;
      if (activeFilter === 'karnataka' && !(s.level === 'State' && s.state === 'Karnataka')) return false;
      if (activeFilter === 'newly_announced' && !s.isNewlyAnnounced) return false;
      if (activeFilter === 'saved' && !savedFarmerIds.has(s.id)) return false;
      if (
        activeFilter === 'financial_assistance' ||
        activeFilter === 'crop_insurance' ||
        activeFilter === 'agricultural_loans' ||
        activeFilter === 'irrigation' ||
        activeFilter === 'seeds_fertilizers' ||
        activeFilter === 'equipment_subsidies'
      ) {
        if (!s.farmerTags?.includes(activeFilter)) return false;
      }

      if (q) {
        const haystack = [
          s.name,
          s.shortName || '',
          s.kannadaName || '',
          s.implementingMinistry,
          s.description,
          s.benefits,
          s.subCategory || '',
          s.portalName,
          ...(s.applicableCrops || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // If eligibility checker has run, sort eligible schemes to the top
    if (eligibilityResults) {
      const order: Record<string, number> = {
        likely_eligible: 1,
        potentially_eligible: 2,
        not_eligible: 3,
      };
      return [...list].sort((a, b) => {
        const ma = matchMap.get(a.id);
        const mb = matchMap.get(b.id);
        const oa = ma ? order[ma.matchStatus] : 4;
        const ob = mb ? order[mb.matchStatus] : 4;
        if (oa !== ob) return oa - ob;
        return (mb?.relevanceScore ?? mb?.matchScore ?? 0) - (ma?.relevanceScore ?? ma?.matchScore ?? 0);
      });
    }

    return list;
  }, [activeFarmerSchemes, activeFilter, searchQuery, savedFarmerIds, eligibilityResults, matchMap]);

  const filterButtons: { key: FarmerFilterKey; en: string; kn: string }[] = [
    { key: 'all', en: `All Active (${activeFarmerSchemes.length})`, kn: `ಎಲ್ಲಾ ಸಕ್ರಿಯ (${activeFarmerSchemes.length})` },
    { key: 'central', en: 'Central Government', kn: 'ಕೇಂದ್ರ ಸರ್ಕಾರ' },
    { key: 'karnataka', en: 'Karnataka State Govt', kn: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸರ್ಕಾರ' },
    { key: 'financial_assistance', en: 'Financial Assistance', kn: 'ಆರ್ಥಿಕ ಸಹಾಯಧನ' },
    { key: 'crop_insurance', en: 'Crop Insurance', kn: 'ಬೆಳೆ ವಿಮೆ' },
    { key: 'agricultural_loans', en: 'Agricultural Loans', kn: 'ಕೃಷಿ ಸಾಲ' },
    { key: 'irrigation', en: 'Irrigation', kn: 'ನೀರಾವರಿ' },
    { key: 'seeds_fertilizers', en: 'Seeds & Fertilizers', kn: 'ಬೀಜ ಮತ್ತು ಗೊಬ್ಬರ' },
    { key: 'equipment_subsidies', en: 'Equipment Subsidies', kn: 'ಕೃಷಿ ಯಂತ್ರೋಪಕರಣ ಸಬ್ಸಿಡಿ' },
    { key: 'newly_announced', en: 'Newly Announced', kn: 'ಹೊಸ ಯೋಜನೆಗಳು' },
    { key: 'saved', en: 'Saved Favourites', kn: 'ಉಳಿಸಿದ ಯೋಜನೆಗಳು' },
  ];

  const eligibleCount = eligibilityResults
    ? eligibilityResults.filter((r) => r.matchStatus === 'likely_eligible').length
    : 0;
  const potentialCount = eligibilityResults
    ? eligibilityResults.filter((r) => r.matchStatus === 'potentially_eligible').length
    : 0;
  const notEligibleCount = eligibilityResults
    ? eligibilityResults.filter((r) => r.matchStatus === 'not_eligible').length
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Language & Quick Action Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <Link to="/" className="hover:text-blue-900 transition-colors">
            {lang === 'kn' ? 'ಮುಖಪುಟ' : 'Home'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-bold">
            {lang === 'kn' ? 'ರೈತರ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು' : 'Farmers Government Schemes'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Kannada / English Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            <Languages className="w-3.5 h-3.5 text-slate-600 ml-1.5 mr-0.5" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                lang === 'en' ? 'bg-white text-blue-950 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang('kn')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                lang === 'kn' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ಕನ್ನಡ
            </button>
          </div>

          <Link
            to="/compare"
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-700 hover:text-blue-900 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Scale className="w-3.5 h-3.5 text-blue-800" />
            <span>
              {lang === 'kn' ? 'ಹೋಲಿಕೆ' : 'Compare'} ({compareIds.length})
            </span>
          </Link>

          <Link
            to="/dashboard?tab=applications"
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-xs font-bold text-slate-700 hover:text-emerald-900 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              {lang === 'kn' ? 'ಅರ್ಜಿ ಟ್ರ್ಯಾಕರ್' : 'Tracked'} ({trackedFarmerApps.length})
            </span>
          </Link>
        </div>
      </div>

      {/* Hero Banner — Visually Consistent with ScholarshipsPage */}
      <div className="bg-linear-to-r from-slate-900 via-blue-950 to-emerald-950 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
            <Sprout className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'kn'
                ? 'ಪರಿಶೀಲಿತ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ರಾಜ್ಯ ಕೃಷಿ ಯೋಜನೆಗಳ ಪೋರ್ಟಲ್'
                : 'Verified Central & State Agricultural Welfare Directory'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-300">
              {activeFarmerSchemes.length} {lang === 'kn' ? 'ಸಕ್ರಿಯ ಯೋಜನೆಗಳು' : 'Active Schemes'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
            {lang === 'kn'
              ? 'ರೈತರ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಕೃಷಿ ಸಹಾಯಧನ'
              : 'Farmers Government Schemes & Agricultural Subsidies'}
          </h1>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
            {lang === 'kn'
              ? 'PM-KISAN, ಫಸಲ್ ಬಿಮಾ ಬೆಳೆ ವಿಮೆ, ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್, ಕೃಷಿ ಸಿಂಚಾಯಿ, ಕರ್ನಾಟಕ ಕೃಷಿ ಭಾಗ್ಯ ಮತ್ತು ರೈತ ಸಿರಿ ಸೇರಿದಂತೆ ಅಧಿಕೃತ .gov.in ರೈತ ಯೋಜನೆಗಳ ಸಂಪೂರ್ಣ ಮಾಹಿತಿ ಮತ್ತು ಅರ್ಹತಾ ಪರಿಶೀಲನೆ.'
              : 'Explore verified Central Government and Karnataka State schemes including PM-KISAN, PM Fasal Bima Yojana, Kisan Credit Card, Soil Health Card, Agriculture Infrastructure Fund, PM Krishi Sinchai Yojana, Karnataka Krishi Bhagya, and Raitha Siri.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowChecker(true);
                document.getElementById('farmer-eligibility-checker')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 whitespace-nowrap"
            >
              <span>{lang === 'kn' ? 'ರೈತ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ' : 'Check Farmer Eligibility'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleOpenFarmerAI}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 text-amber-300" />
              <span>{lang === 'kn' ? 'ರೈತ AI ಸಹಾಯಕ (ಕನ್ನಡ / EN)' : 'Ask Farmer AI (EN / ಕನ್ನಡ)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Newly Announced & Updated Schemes Highlight Strip */}
      {newlyAnnouncedSchemes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-extrabold text-slate-900">
                {lang === 'kn'
                  ? 'ಹೊಸದಾಗಿ ಘೋಷಿತ ಮತ್ತು ನವೀಕರಿಸಿದ ರೈತ ಯೋಜನೆಗಳು'
                  : 'Newly Announced & Updated Farmer Schemes'}
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {newlyAnnouncedSchemes.length} {lang === 'kn' ? 'ನವೀಕರಣಗಳು' : 'updates'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {newlyAnnouncedSchemes.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-semibold">
                    <span className="text-emerald-800 font-bold">
                      {s.level === 'Central' ? 'Central Govt' : `Karnataka State`}
                    </span>
                    <span className="font-mono tabular-nums">Verified {s.lastVerifiedDate}</span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 leading-snug">
                    {lang === 'kn' && s.kannadaName ? s.kannadaName : s.shortName || s.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {s.announcedNote || (lang === 'kn' && s.kannadaSummary ? s.kannadaSummary : s.benefits)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedScheme(s)}
                    className="font-bold text-blue-900 hover:underline whitespace-nowrap"
                  >
                    {lang === 'kn' ? 'ವಿವರ ನೋಡಿ' : 'View Details'}
                  </button>
                  <a
                    href={safeExternalUrl(s.officialUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>{lang === 'kn' ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್' : 'Official Portal'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Smart Farmer Eligibility Checker Toggle + Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowChecker(!showChecker)}
            className="inline-flex items-center gap-2 text-xs font-bold text-blue-900 hover:text-blue-950"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              {showChecker
                ? lang === 'kn'
                  ? 'ಅರ್ಹತಾ ಪರಿಶೀಲನೆ ಫಾರ್ಮ್ ಮರೆಮಾಡಿ'
                  : 'Hide Farmer Eligibility Checker'
                : lang === 'kn'
                ? 'ರೈತ ಅರ್ಹತಾ ಪರಿಶೀಲನೆ ಫಾರ್ಮ್ ತೆರೆಯಿರಿ'
                : 'Open Farmer Eligibility Checker'}
            </span>
          </button>
          {farmerInput && (
            <span className="text-xs text-slate-600">
              {lang === 'kn' ? 'ಪರಿಶೀಲಿಸಿದ ಪ್ರೊಫೈಲ್:' : 'Evaluated for:'}{' '}
              <strong className="text-slate-900">{farmerInput.farmerName}</strong> · {farmerInput.district},{' '}
              {farmerInput.state} · <span className="font-mono tabular-nums">{farmerInput.landholdingAcres} ac</span> ({farmerInput.farmerCategory}) · {farmerInput.cropType}
            </span>
          )}
        </div>

        {showChecker && (
          <FarmerEligibilityChecker
            lang={lang}
            onSubmit={handleCheckerSubmit}
            onReset={handleCheckerReset}
            hasResults={Boolean(eligibilityResults)}
            eligibleCount={eligibleCount}
            potentialCount={potentialCount}
            notEligibleCount={notEligibleCount}
          />
        )}
      </div>

      {/* Smart Search & Multi-Category Filter Bar */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'kn'
                  ? 'ಯೋಜನೆ ಹೆಸರು, ಬೆಳೆ, ನೀರಾವರಿ, KCC, ಕೃಷಿ ಭಾಗ್ಯ, ಬೀಜ ಸಬ್ಸಿಡಿ ಹುಡುಕಿ...'
                  : 'Search PM-KISAN, crop insurance, KCC loan, Krishi Bhagya, Raitha Siri, irrigation...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
            <span className="font-mono tabular-nums font-bold text-slate-900">
              {filteredSchemes.length} / {activeFarmerSchemes.length}
            </span>
            <span>{lang === 'kn' ? 'ಸಕ್ರಿಯ ಯೋಜನೆಗಳು ಕಾಣಿಸುತ್ತಿವೆ' : 'active schemes shown'}</span>
          </div>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setActiveFilter(btn.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                activeFilter === btn.key
                  ? btn.key === 'karnataka'
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-blue-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lang === 'kn' ? btn.kn : btn.en}
            </button>
          ))}
        </div>
      </section>

      {/* Active Farmer Schemes Grid */}
      {filteredSchemes.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
          <Sprout className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'kn' ? 'ಯಾವುದೇ ರೈತ ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ' : 'No matching active farmer schemes found'}
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {activeFilter === 'saved'
              ? lang === 'kn'
                ? 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ರೈತ ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಿಲ್ಲ. ಬುಕ್‌ಮಾರ್ಕ್ ಐಕಾನ್ ಒತ್ತಿ ನಿಮ್ಮ ನೆಚ್ಚಿನ ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಿ.'
                : 'You have not saved any farmer schemes yet. Click the bookmark button on any scheme card to save favourites.'
              : lang === 'kn'
              ? 'ಬೇರೆ ಹುಡುಕಾಟ ಪದ ಅಥವಾ ಫಿಲ್ಟರ್ ಆಯ್ಕೆಮಾಡಿ ಪ್ರಯತ್ನಿಸಿ.'
              : 'Try adjusting your search query or switching back to All Active Schemes.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold transition-colors"
          >
            {lang === 'kn' ? 'ಎಲ್ಲಾ ಯೋಜನೆಗಳನ್ನು ತೋರಿಸಿ' : 'Show All Active Schemes'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSchemes.map((scheme) => (
            <FarmerSchemeCard
              key={scheme.id}
              scheme={scheme}
              lang={lang}
              matchResult={matchMap.get(scheme.id)}
              onViewDetails={(s) => setSelectedScheme(s)}
            />
          ))}
        </div>
      )}

      {/* Essential Farmer Readiness & Official Verification Checklist */}
      <section className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>
              {lang === 'kn'
                ? 'ರೈತ ಅರ್ಜಿದಾರರಿಗೆ ಅಗತ್ಯವಿರುವ ಮುಖ್ಯ ದಾಖಲೆಗಳು ಮತ್ತು ಸೂಚನೆಗಳು'
                : 'Essential Readiness Checklist for Farmer Scheme Applicants'}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-800">
            {lang === 'kn'
              ? 'ಅಧಿಕೃತ .gov.in ಪೋರ್ಟಲ್‌ಗಳಲ್ಲಿ ಮಾತ್ರ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ'
              : 'Apply only on verified .gov.in portals · Zero middlemen fees'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-emerald-950">
          <div className="p-3.5 bg-white/90 rounded-xl border border-emerald-100 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{lang === 'kn' ? '1. ಕರ್ನಾಟಕ FRUITS ID ಮತ್ತು RTC/ಪಹಣಿ' : '1. FRUITS ID & Updated RTC / Pahani'}</span>
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              {lang === 'kn'
                ? 'ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಕೃಷಿ ಸಬ್ಸಿಡಿ, ಕೃಷಿ ಭಾಗ್ಯ, ರೈತ ಸಿರಿ ಮತ್ತು ಬಿತ್ತನೆ ಬೀಜ ಯೋಜನೆಗಳಿಗೆ FRUITS ID ಕಡ್ಡಾಯವಾಗಿದೆ.'
                : 'Register your survey numbers on fruits.karnataka.gov.in (or your state land portal) so RTC records link seamlessly.'}
            </p>
          </div>

          <div className="p-3.5 bg-white/90 rounded-xl border border-emerald-100 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{lang === 'kn' ? '2. ಆಧಾರ್ e-KYC ಮತ್ತು NPCI ಬ್ಯಾಂಕ್ ಖಾತೆ' : '2. Aadhaar e-KYC & NPCI DBT Bank Seed'}</span>
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              {lang === 'kn'
                ? 'PM-KISAN ಕಂತು ಮತ್ತು ಬೆಳೆ ವಿಮೆ ಹಣ ನೇರವಾಗಿ ಜಮೆಯಾಗಲು ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಆಧಾರ್ NPCI ಲಿಂಕ್ ಆಗಿರಬೇಕು.'
                : 'Keep your bank account seeded with Aadhaar (NPCI DBT active) to receive PM-KISAN, PMFBY claims, and state subsidies directly.'}
            </p>
          </div>

          <div className="p-3.5 bg-white/90 rounded-xl border border-emerald-100 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{lang === 'kn' ? '3. ಬೆಳೆ ಸಮೀಕ್ಷೆ ಮತ್ತು ಅಧಿಕೃತ ಪರಿಶೀಲನೆ' : '3. Seasonal Crop Survey & Official Rules'}</span>
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              {lang === 'kn'
                ? 'ಬೆಳೆ ವಿಮೆ ಮತ್ತು ರೈತ ಸಿರಿ ಪ್ರೋತ್ಸಾಹಧನಕ್ಕೆ ಬೆಳೆ ಸಮೀಕ್ಷೆ ಪೂರ್ಣಗೊಳಿಸಿ. ಅಧಿಕೃತ ಪರಿಶೀಲನೆಯ ನಂತರವೇ ಅಂತಿಮ ಅರ್ಹತೆ ಖಚಿತವಾಗುತ್ತದೆ.'
                : 'Complete seasonal crop survey (Bele Samikshe) before deadlines. Preliminary portal matches do not guarantee final sanction.'}
            </p>
          </div>
        </div>
      </section>

      {/* Scheme Detail Modal (Includes Smart Document Checklist, Deadline Reminders, Compare & Ask AI) */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={() => setSelectedScheme(null)}
      />
    </div>
  );
};
