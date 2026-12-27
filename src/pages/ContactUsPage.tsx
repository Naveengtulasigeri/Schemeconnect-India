/**
 * SchemeConnect India - Contact & Helpdesk Page
 */

import React, { useState } from 'react';
import { Mail, PhoneCall, MapPin, Send, CheckCircle2, Building2 } from 'lucide-react';

export const ContactUsPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Contact & Citizen Grievances</h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
          Need assistance understanding scheme eligibility or reporting an outdated deadline? Reach out to our nodal support
          desk.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact Info */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-base text-slate-900">National Support Desk</h3>

            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Nodal Office:</strong>
                  <span>SchemeConnect Civic Informatics Unit, New Delhi - 110001, India</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Email Inquiries:</strong>
                  <span>support@schemeconnect.gov.in (Response within 24 hours)</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <PhoneCall className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block">Toll-Free Helpline:</strong>
                  <span>1800-11-2026 (Mon - Sat, 9:00 AM - 6:00 PM IST)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-2">
            <h4 className="font-bold flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-700" />
              For Official Application Grievances:
            </h4>
            <p className="text-emerald-800 leading-relaxed">
              If your application on NSP, PM-KISAN, or a state portal is delayed or rejected, please contact the respective
              Ministry's grievance officer directly on the <strong>CPGRAMS portal (pgportal.gov.in)</strong>.
            </p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs">
          {submitted ? (
            <div className="text-center py-12 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="font-bold text-base text-slate-900">Message Received</h3>
              <p className="text-xs text-slate-600">
                Thank you for contacting SchemeConnect India. Our helpdesk team will respond to your registered email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 px-4 py-2 rounded-xl bg-blue-900 text-white font-bold text-xs"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Scholarship query / Scheme suggestion"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Describe your question or feedback in detail..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Grievance / Query</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
