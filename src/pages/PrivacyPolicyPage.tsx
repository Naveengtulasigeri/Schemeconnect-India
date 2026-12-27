/**
 * SchemeConnect India - Privacy Policy
 */

import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Data Privacy & Digital Personal Data Protection (DPDP) Act Compliance
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Citizen Privacy Policy</h1>
        <p className="text-xs text-slate-500">Last updated: November 2026</p>
      </div>

      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">1. Core Commitment: Zero High-Risk Identifiers</h2>
          <p>
            SchemeConnect India is an informational preliminary eligibility matching platform. We strictly do not collect,
            require, or store your 12-digit Aadhaar number, biometric credentials, bank account passwords, or debit/credit
            card details during eligibility assessment.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">2. Data We Process for Eligibility Discovery</h2>
          <p>
            To provide accurate rule matching against Central & State guidelines, we process the following voluntary user
            inputs:
          </p>
          <ul className="list-disc list-inside space-y-1 pl-2 text-slate-600">
            <li>Demographic data: Age, gender, state of domicile, district, and rural/urban classification.</li>
            <li>Social & economic markers: Social category (General, OBC, SC, ST, EWS), approximate annual income bracket.</li>
            <li>Education & occupational status: Course type, academic percentage, student/farmer/artisan status.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">3. Purpose of Processing & Consent</h2>
          <p>
            All submitted attributes are processed strictly for the purpose of executing deterministic eligibility rules and
            displaying personalized scholarship and welfare scheme recommendations. Processing occurs with explicit citizen
            consent in compliance with Indian DPDP principles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">4. Third-Party Portals & Redirection</h2>
          <p>
            When you choose to officially apply for a scheme, you are routed directly to the authorized government website
            (e.g., scholarships.gov.in, pmkisan.gov.in, ssp.postmatric.karnataka.gov.in). SchemeConnect India does not act as an
            intermediary for government benefit disbursement.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">5. Citizen Rights & Account Deletion</h2>
          <p>
            Citizens retain full rights to review, modify, or permanently purge their profile data at any time directly through
            the Citizen Dashboard or by contacting privacy@schemeconnect.gov.in.
          </p>
        </section>
      </div>
    </div>
  );
};
