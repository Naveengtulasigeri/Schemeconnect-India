/**
 * SchemeConnect India - Social Welfare Schemes Hub
 * Focuses on women empowerment, maternity assistance, senior citizen pensions, and disability aids.
 */

import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HeartHandshake,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Baby,
  Heart,
  Accessibility,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';

type WelfareFilter = 'All' | 'Women & Child Welfare' | 'Social Security & Pensions' | 'Disability Empowerment';

function mapQueryToWelfareFilter(param: string | null): WelfareFilter {
  if (!param) return 'All';
  const lower = param.toLowerCase();
  if (lower.includes('women') || lower.includes('child') || lower.includes('girl')) return 'Women & Child Welfare';
  if (lower.includes('social') || lower.includes('senior') || lower.includes('pension')) return 'Social Security & Pensions';
  if (lower.includes('disab') || lower.includes('pwd')) return 'Disability Empowerment';
  return 'All';
}

export const WelfareSchemesPage: React.FC = () => {
  const { schemes } = useSchemes();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<WelfareFilter>(() =>
    mapQueryToWelfareFilter(searchParams.get('category'))
  );

  useEffect(() => {
    setCategoryFilter(mapQueryToWelfareFilter(searchParams.get('category')));
  }, [searchParams]);

  // Filter published schemes for Women, Child, Social Security, Disability
  const allWelfareSchemes = schemes.filter(
    (s) =>
      s.status === 'published' &&
      (s.category === 'Women & Child Welfare' ||
        s.category === 'Social Security & Pensions' ||
        s.category === 'Disability Empowerment')
  );

  const welfareSchemes =
    categoryFilter === 'All'
      ? allWelfareSchemes
      : allWelfareSchemes.filter((s) => s.category === categoryFilter);

  const handleSelectFilter = (next: WelfareFilter) => {
    setCategoryFilter(next);
    if (next === 'All') {
      setSearchParams({});
    } else if (next === 'Women & Child Welfare') {
      setSearchParams({ category: 'Women' });
    } else if (next === 'Social Security & Pensions') {
      setSearchParams({ category: 'Social' });
    } else {
      setSearchParams({ category: 'Disability' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Banner */}
      <div className="bg-linear-to-r from-rose-950 via-purple-950 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-rose-300 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
            <HeartHandshake className="w-4 h-4" />
            Social Justice & Citizen Protection
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Welfare, Pension & Disability Benefits
          </h1>
          <p className="text-xs sm:text-sm text-rose-100 leading-relaxed">
            Support for pregnant and lactating mothers (PMMVY), girl child savings (Sukanya Samriddhi), senior citizen
            monthly pensions (IGNOAPS), and modern assistive equipment for Divyangjan (ADIP).
          </p>

          <div className="pt-2">
            <Link
              to="/checker"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Check Social Welfare Eligibility</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-2 pr-1">Category:</span>
        {(
          [
            { value: 'All', label: `All Welfare (${allWelfareSchemes.length})` },
            { value: 'Women & Child Welfare', label: 'Women & Child Welfare' },
            { value: 'Social Security & Pensions', label: 'Senior Citizens & Pensions' },
            { value: 'Disability Empowerment', label: 'Disability (PwD)' },
          ] as { value: WelfareFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => handleSelectFilter(tab.value)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              categoryFilter === tab.value
                ? 'bg-rose-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {welfareSchemes.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-slate-200 space-y-2">
          <p className="font-bold text-slate-900">No welfare schemes found in this category.</p>
          <button
            type="button"
            onClick={() => handleSelectFilter('All')}
            className="px-4 py-2 rounded-xl bg-rose-900 text-white text-xs font-bold"
          >
            Show All Welfare Schemes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {welfareSchemes.map((scheme) => (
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
        onClose={() => setSelectedScheme(null)}
      />
    </div>
  );
};
