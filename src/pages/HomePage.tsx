/**
 * SchemeConnect India - Home Page
 * Modern, civic-inspired portal landing featuring hero discovery, live statistics,
 * category shortcuts, upcoming deadlines, state selectors, and trust assurances.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ArrowRight,
  GraduationCap,
  HeartHandshake,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  ExternalLink,
  ChevronRight,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Users,
  Coins,
  MapPin,
  Compass,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';
import { INDIAN_STATES } from '../data/schemes.ts';
import { OFFICIAL_GOV_PORTALS, getGoogleUpdatesSearchUrl } from '../utils/eligibilityEngine.ts';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { schemes } = useSchemes();

  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('All India');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // Quick search submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/schemes?q=${encodeURIComponent(searchQuery)}&state=${encodeURIComponent(selectedState)}`);
    } else {
      navigate(`/schemes?state=${encodeURIComponent(selectedState)}`);
    }
  };

  // Popular Scholarships
  const popularScholarships = schemes
    .filter((s) => s.category === 'Education & Scholarships' && s.status === 'published')
    .slice(0, 3);

  // Key Flagship Schemes
  const flagshipSchemes = schemes
    .filter((s) => s.category !== 'Education & Scholarships' && s.status === 'published')
    .slice(0, 3);

  // FAQs
  const faqs = [
    {
      q: 'How does SchemeConnect India determine my eligibility?',
      a: 'Our smart rule-based matching engine analyzes your personal, educational, financial, occupational, and domicile data against official eligibility guidelines published by Central Ministries and State Departments. We classify results into Likely Eligible, Potentially Eligible, and Not Eligible, with transparent reason breakdowns.',
    },
    {
      q: 'Does finding a match on SchemeConnect guarantee government approval?',
      a: 'No. SchemeConnect India provides preliminary advisory matching to help citizens discover schemes they may qualify for. Formal approval and sanction are strictly determined by the respective government authorities upon verifying original certificates and field inquiries.',
    },
    {
      q: 'Do I need to submit my Aadhaar card number or bank password here?',
      a: 'Absolutely not. SchemeConnect India is strictly an eligibility discovery and guidance portal. We never collect Aadhaar numbers, biometric data, passwords, or bank credentials during preliminary assessment. You submit official applications directly on authorized .gov.in portals.',
    },
    {
      q: 'Are state government scholarships and welfare schemes included?',
      a: 'Yes. In addition to All-India Central Sector Schemes, we feature state-specific scholarships and welfare schemes (such as Karnataka SSP, Maharashtra Mahadbt, UP scholarship, etc.) matched based on your state of domicile.',
    },
    {
      q: 'Is there any fee or charge to use SchemeConnect India?',
      a: 'No, SchemeConnect India is completely free for all Indian citizens, students, farmers, and welfare beneficiaries. We are committed to making public benefits universally accessible.',
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-linear-to-b from-blue-950 via-indigo-950 to-slate-900 text-white pt-12 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Subtle Decorative Pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:20px_20px]" />

        <div className="max-w-7xl mx-auto relative z-10 text-center space-y-8">
          {/* Top National Portal Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-xs border border-white/15 animate-in fade-in">
            <Sparkles className="w-4 h-4" />
            <span>National Digital Benefits Portal • 100% Free & Verified</span>
          </div>

          {/* Main Headline */}
          <div className="max-w-4xl mx-auto space-y-4">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white">
              Discover Government Schemes & Scholarships{' '}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-amber-400 via-emerald-400 to-sky-300">
                You Are Eligible For.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              One simple profile. Multiple opportunities. Intelligently match with verified scholarships, farmer subsidies,
              maternity benefits, business loans, and social welfare programs across India.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/checker"
              className="px-7 py-3.5 rounded-2xl bg-linear-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-extrabold text-sm sm:text-base shadow-xl hover:shadow-2xl transition-all duration-200 active:scale-95 flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-slate-950" />
              <span>Check My Eligibility Now</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>

            <Link
              to="/schemes"
              className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm sm:text-base backdrop-blur-xs border border-white/20 transition-all flex items-center gap-2"
            >
              <span>Explore All Schemes</span>
              <Compass className="w-4 h-4" />
            </Link>
          </div>

          {/* Unified Search Bar */}
          <div className="max-w-3xl mx-auto pt-6">
            <form
              onSubmit={handleSearch}
              className="p-2 sm:p-2.5 rounded-2xl bg-white shadow-2xl flex flex-col sm:flex-row items-center gap-2 border border-slate-200"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2 w-full">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search scholarship name, PM-KISAN, SC/ST grant, Mudra loan..."
                  className="w-full text-slate-800 placeholder-slate-400 text-xs sm:text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto px-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                </div>
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none w-full sm:w-44"
                >
                  <option value="All India">All India / Central</option>
                  {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs sm:text-sm transition-colors shrink-0"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Official Gov Portals & Live Google Updates Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-200">
              <span className="text-slate-300 font-semibold">Search Official Gov Portals:</span>
              {OFFICIAL_GOV_PORTALS.map((portal) => (
                <a
                  key={portal.url}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors"
                >
                  <span>{portal.name}</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              ))}
              {searchQuery.trim() && (
                <a
                  href={getGoogleUpdatesSearchUrl(searchQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 font-semibold transition-colors"
                >
                  <Search className="w-3 h-3" />
                  <span>Search Google for latest updates on &lsquo;{searchQuery.trim()}&rsquo;</span>
                </a>
              )}
            </div>
          </div>

          {/* Real-time Impact Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 border-t border-white/10 text-center">
            <div className="p-3">
              <div className="text-2xl sm:text-3xl font-black text-amber-400">
                {schemes.filter((s) => s.status === 'published').length}+
              </div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Govt & CSR Schemes</div>
            </div>
            <div className="p-3">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400">₹12,000+ Cr</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Annual Benefits Mapped</div>
            </div>
            <div className="p-3">
              <div className="text-2xl sm:text-3xl font-black text-sky-400">28 States & UTs</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Central & State Coverage</div>
            </div>
            <div className="p-3">
              <div className="text-2xl sm:text-3xl font-black text-purple-300">100% Free</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Official .gov.in Routing</div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW SCHEMECONNECT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Simple 4-Step Process
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            How SchemeConnect India Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Eliminating paperwork confusion and middle-men by matching citizens directly with verified government portals.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg transition-all space-y-3 relative">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-900 flex items-center justify-center font-extrabold text-lg">
              1
            </div>
            <h3 className="font-bold text-base text-slate-900">Enter Your Profile</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Provide basic personal, academic, socio-economic, and occupation details once. Zero sensitive credentials required.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg transition-all space-y-3 relative">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-900 flex items-center justify-center font-extrabold text-lg">
              2
            </div>
            <h3 className="font-bold text-base text-slate-900">Rule-Based Evaluation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our automated engine checks your age, income ceiling, caste, education, and landholding against all active schemes.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg transition-all space-y-3 relative">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-extrabold text-lg">
              3
            </div>
            <h3 className="font-bold text-base text-slate-900">Review Match Insights</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Discover Likely Eligible schemes with clear reasons explaining why you qualify, plus required verification documents.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg transition-all space-y-3 relative">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-extrabold text-lg">
              4
            </div>
            <h3 className="font-bold text-base text-slate-900">Apply on Official Portal</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Click directly through to official government portals (NSP, PM-KISAN, SSP) and track application progress in your dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* POPULAR SCHOLARSHIPS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              <span>Student Opportunities</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Popular Scholarships & Fellowships
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Fee waivers, maintenance allowances, and merit fellowships for school and university students.
            </p>
          </div>

          <Link
            to="/scholarships"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 px-4 py-2 rounded-xl transition-colors shrink-0"
          >
            <span>View All Scholarships</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {popularScholarships.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              scheme={scheme}
              onViewDetails={(s) => setSelectedScheme(s)}
            />
          ))}
        </div>
      </section>

      {/* LATEST GOVERNMENT SCHEMES SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
              <Landmark className="w-4 h-4 text-emerald-600" />
              <span>Citizen Livelihood & Welfare</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Flagship Government Schemes
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Direct cash transfers for farmers, healthcare coverage, and collateral-free enterprise loans.
            </p>
          </div>

          <Link
            to="/government-schemes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-4 py-2 rounded-xl transition-colors shrink-0"
          >
            <span>View All Government Schemes</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {flagshipSchemes.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              scheme={scheme}
              onViewDetails={(s) => setSelectedScheme(s)}
            />
          ))}
        </div>
      </section>

      {/* SCHEMES BY CATEGORY BROWSER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Explore Schemes by Beneficiary Category
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Tailored government initiatives catering to specific social, economic, and occupational sectors.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            {
              name: 'Students',
              icon: '🎓',
              path: '/scholarships',
              count: `${schemes.filter((s) => s.category === 'Education & Scholarships' && s.status === 'published').length} Schemes`,
            },
            {
              name: 'Farmers',
              icon: '🌾',
              path: '/farmers',
              count: `${schemes.filter((s) => s.category === 'Farmer Welfare & Agriculture' && s.status === 'published').length} Schemes`,
            },
            {
              name: 'Women & Girls',
              icon: '👩',
              path: '/welfare-schemes?category=Women',
              count: `${schemes.filter((s) => s.category === 'Women & Child Welfare' && s.status === 'published').length} Schemes`,
            },
            {
              name: 'Senior Citizens',
              icon: '👴',
              path: '/welfare-schemes?category=Social',
              count: `${schemes.filter((s) => s.category === 'Social Security & Pensions' && s.status === 'published').length} Schemes`,
            },
            {
              name: 'Disabled (PwD)',
              icon: '♿',
              path: '/welfare-schemes?category=Disability',
              count: `${schemes.filter((s) => s.category === 'Disability Empowerment' && s.status === 'published').length} Schemes`,
            },
            {
              name: 'Entrepreneurs',
              icon: '💼',
              path: '/government-schemes?category=Financial',
              count: `${schemes.filter((s) => s.category === 'Financial Inclusion & Business Loans' && s.status === 'published').length} Schemes`,
            },
          ].map((cat, idx) => (
            <Link
              key={idx}
              to={cat.path}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all text-center space-y-2 group"
            >
              <div className="text-3xl mb-1 group-hover:scale-110 transition-transform">{cat.icon}</div>
              <h4 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-blue-900">{cat.name}</h4>
              <span className="text-[11px] text-slate-500 block font-mono tabular-nums">{cat.count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* STATE-WISE PORTALS SELECTOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-10 rounded-3xl bg-linear-to-br from-slate-900 via-indigo-950 to-blue-950 text-white shadow-xl relative overflow-hidden">
          <div className="max-w-3xl space-y-4">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full">
              State-Wise Welfare Integration
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Looking for State Government Benefits?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Explore state scholarships and citizen welfare schemes across Karnataka, Maharashtra, Uttar Pradesh, Tamil
              Nadu, Bihar, and all 28 states and 8 union territories.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {['Karnataka', 'Maharashtra', 'Uttar Pradesh', 'Tamil Nadu', 'Delhi (NCT)'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => navigate(`/schemes?state=${encodeURIComponent(st)}`)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold transition-colors"
                >
                  📍 {st}
                </button>
              ))}
              <Link
                to="/schemes"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 underline flex items-center gap-1"
              >
                <span>View all 28 States</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CITIZEN PRIVACY & TRUST BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-3xl bg-emerald-50/80 border border-emerald-200 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-lg text-emerald-950">Citizen Privacy & Safety First</h3>
              <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed max-w-2xl">
                We believe in transparent public service. SchemeConnect India never requests Aadhaar OTPs, bank credentials,
                or financial deposits. All evaluations are preliminary, deterministic calculations based solely on user inputs.
              </p>
            </div>
          </div>

          <Link
            to="/privacy-policy"
            className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors shrink-0 shadow-xs"
          >
            Read Privacy Commitments
          </Link>
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Clear answers about eligibility matching, application procedures, and security.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 hover:text-blue-900 transition-colors"
                >
                  <span>{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Scheme Detail Modal */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={() => setSelectedScheme(null)}
      />
    </div>
  );
};
