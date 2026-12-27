/**
 * SchemeConnect India - Government Schemes Hub
 * Focuses on central government flagship initiatives: PM-KISAN, Ayushman Bharat, PMMY Mudra, PM-Awas.
 */

import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Landmark,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Wheat,
  Briefcase,
  HeartPulse,
  Home,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';

type GovtSectorFilter =
  | 'All'
  | 'Farmer Welfare & Agriculture'
  | 'Financial Inclusion & Business Loans'
  | 'Healthcare & Health Insurance'
  | 'Housing & Rural Development'
  | 'Employment & Skill Development';

function mapQueryToGovtFilter(param: string | null): GovtSectorFilter {
  if (!param) return 'All';
  const lower = param.toLowerCase();
  if (lower.includes('financial') || lower.includes('business') || lower.includes('loan') || lower.includes('entrepreneur')) {
    return 'Financial Inclusion & Business Loans';
  }
  if (lower.includes('farm') || lower.includes('agri')) return 'Farmer Welfare & Agriculture';
  if (lower.includes('health')) return 'Healthcare & Health Insurance';
  if (lower.includes('hous') || lower.includes('rural')) return 'Housing & Rural Development';
  if (lower.includes('employ') || lower.includes('skill')) return 'Employment & Skill Development';
  return 'All';
}

export const GovernmentSchemesPage: React.FC = () => {
  const { schemes } = useSchemes();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [sectorFilter, setSectorFilter] = useState<GovtSectorFilter>(() =>
    mapQueryToGovtFilter(searchParams.get('category'))
  );

  useEffect(() => {
    setSectorFilter(mapQueryToGovtFilter(searchParams.get('category')));
  }, [searchParams]);

  // Published schemes from Agriculture, Health, Business, Housing, Skill Development
  const allGovtSchemes = schemes.filter(
    (s) =>
      s.status === 'published' &&
      (s.category === 'Farmer Welfare & Agriculture' ||
        s.category === 'Financial Inclusion & Business Loans' ||
        s.category === 'Healthcare & Health Insurance' ||
        s.category === 'Housing & Rural Development' ||
        s.category === 'Employment & Skill Development')
  );

  const govtSchemes =
    sectorFilter === 'All'
      ? allGovtSchemes
      : allGovtSchemes.filter((s) => s.category === sectorFilter);

  const handleSelectSector = (next: GovtSectorFilter) => {
    setSectorFilter(next);
    if (next === 'All') {
      setSearchParams({});
    } else if (next === 'Financial Inclusion & Business Loans') {
      setSearchParams({ category: 'Financial' });
    } else if (next === 'Farmer Welfare & Agriculture') {
      setSearchParams({ category: 'Agriculture' });
    } else if (next === 'Healthcare & Health Insurance') {
      setSearchParams({ category: 'Healthcare' });
    } else if (next === 'Housing & Rural Development') {
      setSearchParams({ category: 'Housing' });
    } else {
      setSearchParams({ category: 'Employment' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Banner */}
      <div className="bg-linear-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
            <Landmark className="w-4 h-4" />
            Central Sector & Centrally Sponsored Schemes
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Flagship Government Schemes
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
            Direct income support for farmers (PM-KISAN), universal secondary and tertiary health insurance (Ayushman
            Bharat), collateral-free business loans (MUDRA), and rural housing subsidies (PMAY-G).
          </p>

          <div className="pt-2">
            <Link
              to="/checker"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Check Livelihood Eligibility</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Sector Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-2 pr-1">Sector:</span>
        {(
          [
            { value: 'All', label: `All Govt Schemes (${allGovtSchemes.length})` },
            { value: 'Farmer Welfare & Agriculture', label: 'Agriculture & Farmers' },
            { value: 'Financial Inclusion & Business Loans', label: 'Entrepreneurs & Loans' },
            { value: 'Healthcare & Health Insurance', label: 'Healthcare' },
            { value: 'Housing & Rural Development', label: 'Housing' },
            { value: 'Employment & Skill Development', label: 'Skill Development' },
          ] as { value: GovtSectorFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => handleSelectSector(tab.value)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              sectorFilter === tab.value
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {govtSchemes.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-slate-200 space-y-2">
          <p className="font-bold text-slate-900">No government schemes found in this sector.</p>
          <button
            type="button"
            onClick={() => handleSelectSector('All')}
            className="px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold"
          >
            Show All Government Schemes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {govtSchemes.map((scheme) => (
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
