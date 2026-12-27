/**
 * SchemeConnect India - About Us Page
 * Highlights the platform's public service mission, transparency standards, and civic architecture.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ShieldCheck, HeartHandshake, Sparkles, Award, ArrowRight } from 'lucide-react';

export const AboutUsPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold uppercase tracking-wider">
          <Landmark className="w-3.5 h-3.5" />
          Our National Civic Mission
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Democratizing Access to Government Welfare in India
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Millions of Indian students, farmers, women, and marginalized citizens miss out on thousands of crores in
          subsidies and scholarships simply because they do not know what they qualify for. SchemeConnect India solves
          this information gap.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Deterministic Matching</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            We evaluate eligibility based on published government criteria, not opaque AI guesswork. Every match includes
            transparent explanations of which conditions passed.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Zero Sensitive Credentials</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            We never collect Aadhaar cards, biometrics, bank passwords, or debit pins during initial matching. You apply
            directly on authorized government portals.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">100% Free Public Good</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            SchemeConnect is dedicated to the public interest. There are zero agent commissions, no subscriptions, and no
            hidden fees.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-linear-to-r from-blue-950 to-indigo-950 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold">Ready to Discover Your Benefits?</h2>
          <p className="text-xs sm:text-sm text-blue-200">
            Spend 2 minutes filling out your profile and discover scholarships and schemes tailored to you.
          </p>
        </div>
        <Link
          to="/checker"
          className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all shrink-0 flex items-center gap-2"
        >
          <span>Check Eligibility Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
