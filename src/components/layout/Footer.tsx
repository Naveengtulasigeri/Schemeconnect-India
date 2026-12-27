/**
 * SchemeConnect India - Civic Footer
 * Features national initiative links, official disclaimers, helplines, and portal resources.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ShieldCheck, ExternalLink, PhoneCall, AlertCircle, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      {/* National Portal Links Banner */}
      <div className="bg-slate-950/80 border-b border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <span className="font-semibold text-slate-200">Official Government Portals:</span>
            <span>All applications are routed directly to authorized .gov.in portals</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a
              href="https://scholarships.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              National Scholarship Portal (NSP) <ExternalLink className="w-3 h-3 text-slate-500" />
            </a>
            <span className="text-slate-700">|</span>
            <a
              href="https://dbtbharat.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              DBT Bharat Portal <ExternalLink className="w-3 h-3 text-slate-500" />
            </a>
            <span className="text-slate-700">|</span>
            <a
              href="https://pmkisan.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              PM-KISAN Portal <ExternalLink className="w-3 h-3 text-slate-500" />
            </a>
            <span className="text-slate-700">|</span>
            <a
              href="https://jansamarth.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              JanSamarth Credit <ExternalLink className="w-3 h-3 text-slate-500" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Footer Directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Col 1: Identity & Mission */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-700 to-indigo-800 text-white flex items-center justify-center shadow-md">
                <Landmark className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-white font-sans">
                  Scheme<span className="text-emerald-400">Connect</span> India
                </span>
                <p className="text-xs text-slate-400 font-medium">Empowering Citizens with Direct Benefits</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed pr-4">
              SchemeConnect India is an intelligent citizen discovery and preliminary eligibility assessment platform.
              We match Indian students, farmers, women, entrepreneurs, and senior citizens with verified Central and State
              government welfare schemes and scholarships.
            </p>
            <div className="flex items-center gap-3 pt-2 text-xs text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Free Public Service • Zero Credentials Stored</span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100 mb-4">Scheme Categories</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/scholarships" className="hover:text-white transition-colors">
                  Education & Scholarships
                </Link>
              </li>
              <li>
                <Link to="/farmers" className="hover:text-white transition-colors">
                  Farmers Schemes & PM-KISAN
                </Link>
              </li>
              <li>
                <Link to="/welfare-schemes" className="hover:text-white transition-colors">
                  Women & Child Welfare (PMMVY)
                </Link>
              </li>
              <li>
                <Link to="/welfare-schemes" className="hover:text-white transition-colors">
                  Social Security & Pensions
                </Link>
              </li>
              <li>
                <Link to="/government-schemes" className="hover:text-white transition-colors">
                  Healthcare (Ayushman Bharat)
                </Link>
              </li>
              <li>
                <Link to="/government-schemes" className="hover:text-white transition-colors">
                  Mudra & Business Loans
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick Platform Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100 mb-4">Platform Services</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/checker" className="hover:text-white transition-colors text-amber-400 font-medium">
                  ✦ Check My Eligibility
                </Link>
              </li>
              <li>
                <Link to="/schemes" className="hover:text-white transition-colors">
                  Browse All 12+ Schemes
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Citizen Dashboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard?tab=applications" className="hover:text-white transition-colors">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors text-indigo-400">
                  Nodal Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: National Helplines & Support */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100 mb-4">Official Helplines</h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
                <p className="font-bold text-slate-200 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                  National Scholarship: 0120-6619540
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">helpdesk@nsp.gov.in</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
                <p className="font-bold text-slate-200 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
                  PM-KISAN Helpline: 155261 / 1800115526
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Toll-free 24/7 Farmer Support</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
                <p className="font-bold text-slate-200 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-blue-400" />
                  Ayushman Bharat: 14555
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">National Health Agency</p>
              </div>
            </div>
          </div>
        </div>

        {/* Public Advisory & Disclaimer Box */}
        <div className="mt-10 p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 flex items-start gap-3 text-xs text-slate-400">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-slate-200">Official Advisory & Preliminary Matching Disclaimer</p>
            <p className="leading-relaxed">
              SchemeConnect India provides preliminary automated rule-matching based on user-entered attributes. Eligibility matching
              does NOT constitute official government sanction or guarantee approval. All welfare applications are strictly processed,
              verified against field records, and approved by the respective Central Ministries, State Welfare Departments, or District
              Authorities through the designated official portals. We do not ask for or collect Aadhaar biometrics, passwords, or bank account credentials.
            </p>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SchemeConnect India. Designed for Indian Citizens, Students, and Welfare Beneficiaries.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/about" className="hover:text-slate-300 transition-colors">
              About Us
            </Link>
            <Link to="/feedback" className="hover:text-slate-300 transition-colors font-semibold text-amber-300">
              Feedback
            </Link>
            <Link to="/privacy-policy" className="hover:text-slate-300 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-slate-300 transition-colors">
              Terms of Service
            </Link>
            <Link to="/contact" className="hover:text-slate-300 transition-colors">
              Contact & Grievances
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
