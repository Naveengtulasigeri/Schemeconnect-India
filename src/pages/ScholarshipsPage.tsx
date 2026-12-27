/**
 * SchemeConnect India - Dedicated Scholarships & Fellowships Hub
 * Tailored specifically for Indian school, college, technical, and research students.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  School,
  Award,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import { SchemeCard } from '../components/schemes/SchemeCard.tsx';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';
import { Scheme } from '../types/index.ts';

export const ScholarshipsPage: React.FC = () => {
  const { schemes } = useSchemes();
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [studentCategoryFilter, setStudentCategoryFilter] = useState<'All' | 'Government' | 'Private' | 'SC' | 'ST' | 'OBC' | 'Merit'>('All');

  // Filter published scholarships
  const scholarships = schemes.filter((s) => {
    if (s.status !== 'published' || s.category !== 'Education & Scholarships') return false;
    if (studentCategoryFilter === 'Government' && s.level === 'Private') return false;
    if (studentCategoryFilter === 'Private' && s.level !== 'Private') return false;
    if (studentCategoryFilter === 'SC' && !s.eligibilityRules.allowedCategories?.includes('SC')) return false;
    if (studentCategoryFilter === 'ST' && !s.eligibilityRules.allowedCategories?.includes('ST')) return false;
    if (studentCategoryFilter === 'OBC' && !s.eligibilityRules.allowedCategories?.includes('OBC')) return false;
    if (studentCategoryFilter === 'Merit' && s.eligibilityRules.minAcademicPercentage === undefined) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner for Students */}
      <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-indigo-950 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
            <GraduationCap className="w-4 h-4" />
            Government & Private CSR Scholarships Directory
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Scholarships & Fellowships Directory
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
            Discover Central and State scholarships (NSP, SSP, Post-Matric) alongside prestigious <strong>Private & CSR Foundation scholarships</strong> (Reliance Foundation, HDFC Parivartan, Tata Trusts, Infosys Foundation, Sitaram Jindal).
          </p>

          <div className="pt-2">
            <Link
              to="/checker"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Check Student Eligibility</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Sub-Filters Pill Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-2 pr-1">Filter by Type:</span>
        {(['All', 'Government', 'Private', 'SC', 'ST', 'OBC', 'Merit'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setStudentCategoryFilter(filter)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              studentCategoryFilter === filter
                ? filter === 'Private'
                  ? 'bg-purple-900 text-white shadow-xs'
                  : 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {filter === 'All' && `All Scholarships (${schemes.filter((s) => s.status === 'published' && s.category === 'Education & Scholarships').length})`}
            {filter === 'Government' && 'Govt (Central & State)'}
            {filter === 'Private' && 'Corporate & CSR Foundation'}
            {filter === 'SC' && 'SC Scholarships'}
            {filter === 'ST' && 'ST Scholarships'}
            {filter === 'OBC' && 'OBC Scholarships'}
            {filter === 'Merit' && 'Merit-Based (≥60%)'}
          </button>
        ))}
      </div>

      {/* Scholarships Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scholarships.map((scheme) => (
          <SchemeCard
            key={scheme.id}
            scheme={scheme}
            onViewDetails={(s) => setSelectedScheme(s)}
          />
        ))}
      </div>

      {/* Student Checklist Guidance Box */}
      <div className="p-6 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
        <div className="flex items-center gap-2 text-indigo-950 font-bold text-sm">
          <BookOpen className="w-4 h-4 text-indigo-700" />
          <span>Essential Checklist for Scholarship Applicants</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-indigo-900">
          <div className="p-3 bg-white/80 rounded-xl border border-indigo-100">
            <strong>1. Active Bank Account</strong>
            <p className="text-[11px] text-slate-600 mt-1">
              Your bank account must be seeded with Aadhaar and mapped with NPCI to receive direct DBT credits.
            </p>
          </div>
          <div className="p-3 bg-white/80 rounded-xl border border-indigo-100">
            <strong>2. Income & Caste Certificate</strong>
            <p className="text-[11px] text-slate-600 mt-1">
              Ensure RD certificates issued by Tahsildar/Revenue authority are valid for the current academic session.
            </p>
          </div>
          <div className="p-3 bg-white/80 rounded-xl border border-indigo-100">
            <strong>3. Institutional Bonafide</strong>
            <p className="text-[11px] text-slate-600 mt-1">
              Verify your college course affiliation and obtain e-Attestation or bonafide seal from your nodal officer.
            </p>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={() => setSelectedScheme(null)}
      />
    </div>
  );
};
