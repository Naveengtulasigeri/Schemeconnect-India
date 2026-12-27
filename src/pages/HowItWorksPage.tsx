/**
 * SchemeConnect India - How It Works Page
 * Detailed walkthrough of questionnaire inputs, matching engine logic, documents, and application.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, CheckCircle2, ArrowRight, HelpCircle, FileCheck2, ExternalLink } from 'lucide-react';

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          How SchemeConnect India Works
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          From profile entry to direct portal routing: a transparent guide to our eligibility assessment process.
        </p>
      </div>

      <div className="space-y-6">
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-blue-900 text-white font-extrabold text-sm flex items-center justify-center">
              1
            </span>
            <h2 className="text-lg font-bold text-slate-900">Step 1: Enter Profile Attributes</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pl-11">
            You enter your basic personal details (age, gender, state of domicile), social category (SC, ST, OBC, General,
            EWS), annual family income, current educational stage, and occupation. No sensitive credentials (such as Aadhaar
            biometrics or bank passwords) are requested.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-indigo-900 text-white font-extrabold text-sm flex items-center justify-center">
              2
            </span>
            <h2 className="text-lg font-bold text-slate-900">Step 2: Rule-Based Evaluation</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pl-11">
            Our backend matching engine iterates over all certified Central and State schemes. It evaluates mandatory
            conditions (such as maximum family income ceilings, age ranges, gender requirements, and state domiciles).
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center">
              3
            </span>
            <h2 className="text-lg font-bold text-slate-900">Step 3: Outcome Classification</h2>
          </div>
          <div className="pl-11 space-y-2 text-xs text-slate-600 leading-relaxed">
            <p>Every scheme is classified into three transparent tiers:</p>
            <ul className="list-disc list-inside space-y-1 font-medium text-slate-700">
              <li>
                <strong className="text-emerald-800">Likely Eligible:</strong> All mandatory eligibility criteria are
                verified against your entered profile.
              </li>
              <li>
                <strong className="text-amber-800">Potentially Eligible:</strong> Primary conditions match, but additional
                documents (e.g. caste validity, institutional bonafide) require verification.
              </li>
              <li>
                <strong className="text-slate-600">Not Eligible:</strong> One or more mandatory conditions (e.g. income
                ceiling exceeded, course mismatch) failed with explicit explanation.
              </li>
            </ul>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-amber-600 text-white font-extrabold text-sm flex items-center justify-center">
              4
            </span>
            <h2 className="text-lg font-bold text-slate-900">Step 4: Official Portal Application & Tracking</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pl-11">
            We provide direct links to the official government portal (National Scholarship Portal, PM-KISAN, Karnataka SSP,
            JanSamarth). You apply officially, and track milestones directly inside your SchemeConnect Dashboard.
          </p>
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          to="/checker"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-900 hover:bg-blue-950 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Start Your Eligibility Check</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
