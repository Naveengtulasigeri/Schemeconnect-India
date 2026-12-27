/**
 * SchemeConnect India - Browse All Schemes Catalog
 * Comprehensive directory with multi-dimensional filtering by jurisdiction, category, benefits, and state.
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Building2,
  Calendar,
  Layers,
  MapPin,
  Sparkles,
  SlidersHorizontal,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme, SchemeCategory, SchemeLevel } from '../types/index.ts';
import { INDIAN_STATES, SCHEME_CATEGORIES_LIST } from '../data/schemes.ts';
import { OFFICIAL_GOV_PORTALS, getGoogleUpdatesSearchUrl } from '../utils/eligibilityEngine.ts';

export const BrowseSchemesPage: React.FC = () => {
  const { schemes } = useSchemes();
  const [searchParams, setSearchParams] = useSearchParams();
  const { schemeId } = useParams<{ schemeId?: string }>();
  const navigate = useNavigate();

  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);

  // Read URL query params
  const initialQuery = searchParams.get('q') || '';
  const initialState = searchParams.get('state') || 'All India';
  const initialCategory = searchParams.get('category') || 'All';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedState, setSelectedState] = useState(initialState);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [selectedBenefit, setSelectedBenefit] = useState<string>('All');

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    setSelectedState(searchParams.get('state') || 'All India');
    setSelectedCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  // Open scheme detail modal automatically when navigated via /schemes/:schemeId or /schemes?scheme=...
  useEffect(() => {
    const targetId = schemeId || searchParams.get('scheme');
    if (!targetId) return;
    const found = schemes.find((s) => s.id === targetId || s.slug === targetId);
    if (found) {
      setSelectedScheme(found);
    }
  }, [schemeId, searchParams, schemes]);

  const handleCloseModal = () => {
    setSelectedScheme(null);
    if (schemeId) {
      navigate('/schemes', { replace: true });
    } else if (searchParams.has('scheme')) {
      const next = new URLSearchParams(searchParams);
      next.delete('scheme');
      setSearchParams(next, { replace: true });
    }
  };

  const publishedCount = useMemo(
    () => schemes.filter((s) => s.status === 'published').length,
    [schemes]
  );

  // Filter schemes
  const filteredSchemes = useMemo(() => {
    return schemes.filter((s) => {
      if (s.status !== 'published') return false;

      // Search keyword match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = s.name.toLowerCase().includes(q);
        const matchesDesc = s.description.toLowerCase().includes(q);
        const matchesMinistry = s.implementingMinistry.toLowerCase().includes(q);
        const matchesBenefit = s.benefits.toLowerCase().includes(q);
        const matchesBeneficiary = s.targetBeneficiaries.some((b) => b.toLowerCase().includes(q));
        if (!matchesName && !matchesDesc && !matchesMinistry && !matchesBenefit && !matchesBeneficiary) {
          return false;
        }
      }

      // State match
      if (selectedState !== 'All India') {
        const isCentral = s.level === 'Central';
        const matchesState = s.state === selectedState || s.eligibilityRules.states?.includes(selectedState);
        if (!isCentral && !matchesState) return false;
      }

      // Category match
      if (selectedCategory !== 'All') {
        if (!s.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
          return false;
        }
      }

      // Level match
      if (selectedLevel !== 'All') {
        if (s.level !== selectedLevel) return false;
      }

      // Benefit type
      if (selectedBenefit !== 'All') {
        if (!s.benefitType.toLowerCase().includes(selectedBenefit.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [schemes, searchQuery, selectedState, selectedCategory, selectedLevel, selectedBenefit]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedState('All India');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSelectedBenefit('All');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Directory Page Title */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5" />
          Verified Central & State Schemes Directory
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Browse All Government Schemes & Scholarships
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
          Explore over {publishedCount}+ verified schemes across central ministries, state portals, and prestigious corporate & CSR foundations
          (Reliance Foundation, Tata Trusts, Infosys Foundation, HDFC Parivartan, Sitaram Jindal).
        </p>
      </div>

      {/* Faceted Filter Toolbar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        {/* Search Input Row */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by scheme name, keywords, ministry, or beneficiary category (e.g. SC, Farmer, Girl Child)..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
          />
        </div>

        {/* Official Gov Portals & Live Google Updates Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-600">Search Official Gov Portals:</span>
            {OFFICIAL_GOV_PORTALS.map((portal) => (
              <a
                key={portal.url}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 font-semibold transition-colors"
              >
                <span>{portal.name}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            ))}
          </div>

          {searchQuery.trim() && (
            <a
              href={getGoogleUpdatesSearchUrl(searchQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold transition-colors"
            >
              <Search className="w-3 h-3 shrink-0" />
              <span>Search Google for latest updates on &lsquo;{searchQuery.trim()}&rsquo;</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>

        {/* Dropdowns Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Category Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none"
            >
              <option value="All">All Categories</option>
              {SCHEME_CATEGORIES_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Domicile State */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              State / Region
            </label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none"
            >
              <option value="All India">All India / Central</option>
              {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Scheme Level */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Jurisdiction Level
            </label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Central">Central Govt Schemes</option>
              <option value="State">State Govt Schemes</option>
              <option value="Private">Private / CSR Foundation Scholarships</option>
            </select>
          </div>

          {/* Benefit Type */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Benefit Type
            </label>
            <select
              value={selectedBenefit}
              onChange={(e) => setSelectedBenefit(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none"
            >
              <option value="All">All Benefit Types</option>
              <option value="Financial">Direct Financial Assistance</option>
              <option value="Scholarship">Scholarship / Fellowship</option>
              <option value="Loan">Subsidized Loan / Credit</option>
              <option value="Insurance">Insurance Coverage</option>
              <option value="Pension">Pension</option>
              <option value="In-Kind">Equipment / Assistive Devices</option>
            </select>
          </div>
        </div>

        {/* Results Counter & Reset */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="font-semibold text-slate-600">
            Showing <strong className="text-slate-900">{filteredSchemes.length}</strong> matching schemes
          </span>

          <button
            type="button"
            onClick={handleResetFilters}
            className="text-blue-900 hover:text-blue-950 font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Schemes Grid */}
      {filteredSchemes.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-3xl bg-white border border-slate-200 space-y-3">
          <Layers className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-bold text-lg text-slate-900">No schemes found matching criteria</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try resetting your search query or choosing "All India" to view all available welfare schemes.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-2 px-4 py-2 rounded-xl bg-blue-900 text-white font-bold text-xs"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSchemes.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              scheme={scheme}
              onViewDetails={(s) => setSelectedScheme(s)}
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={handleCloseModal}
      />
    </div>
  );
};
