/**
 * SchemeConnect India - Terms and Conditions
 */

import React from 'react';
import { AlertCircle } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Terms and Conditions of Use</h1>
        <p className="text-xs text-slate-500">Effective: November 2026</p>
      </div>

      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">1. Nature of Public Service</h2>
          <p>
            SchemeConnect India is an independent eligibility assessment tool designed to help citizens navigate government
            welfare policies. SchemeConnect India is not an official government agency and does not issue sanctions or financial
            disbursements.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">2. Preliminary Matching Disclaimer</h2>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              A status of "Likely Eligible" or "Potentially Eligible" on SchemeConnect indicates solely that the user-provided
              profile matches documented rules. It DOES NOT guarantee approval or fund transfer by the Government of India or State
              Governments. Final approval is subject to document scrutiny, quota availability, and field verification by the
              respective nodal officers.
            </p>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">3. Verification Against Official Sources</h2>
          <p>
            While administrators make every reasonable effort to keep eligibility parameters, deadlines, and guidelines up to
            date with published ministry gazettes, citizens must verify all terms against the official portals prior to submission.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">4. Prohibited Uses</h2>
          <p>
            Users agree not to submit fraudulent or false identity markers, automate scraper requests, or misrepresent
            SchemeConnect India as an authorized agent for government tender or payment collection.
          </p>
        </section>
      </div>
    </div>
  );
};
