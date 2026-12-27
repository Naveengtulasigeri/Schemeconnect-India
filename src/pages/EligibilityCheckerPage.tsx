/**
 * SchemeConnect India - Eligibility Checker Page Wrapper
 * Allows all visitors to evaluate scholarship & welfare eligibility directly without authentication.
 */

import React from 'react';
import { EligibilityWizard } from '../components/checker/EligibilityWizard.tsx';
import { ShieldCheck, FileText, CheckCircle } from 'lucide-react';

export const EligibilityCheckerPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Questionnaire Wizard */}
      <EligibilityWizard />

      {/* Helpful Guidelines & FAQs */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-blue-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Zero Credentials Stored</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            We never ask for your Aadhaar card number, bank passwords, or confidential OTPs. We only calculate rule criteria.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-blue-900">
            <CheckCircle className="w-4 h-4 text-blue-600" />
            <span>Transparent Matching</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Every match comes with a detailed list of evaluated criteria showing why you qualify and which certificates to prepare.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-blue-900">
            <FileText className="w-4 h-4 text-amber-600" />
            <span>Direct Official Links</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Once matched, click directly through to the official .gov.in portal (NSP, PM-KISAN, State SSP) to submit applications.
          </p>
        </div>
      </div>
    </div>
  );
};
