/**
 * SchemeConnect India - Reusable Feedback Panel
 * Persists submitted feedback locally in localStorage so it works immediately with zero backend setup.
 */

import React, { useState, useEffect } from 'react';
import {
  MessageSquarePlus,
  Star,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Flag,
  Clock,
} from 'lucide-react';

export type FeedbackType =
  | 'Wrong Deadline / Info'
  | 'Design / Bug'
  | 'Feature Idea'
  | 'General';

export interface FeedbackEntry {
  id: string;
  type: FeedbackType;
  rating?: number;
  message: string;
  schemeName?: string;
  contact?: string;
  submittedAt: string;
}

const FEEDBACK_STORAGE_KEY = 'schemeconnect_feedback_v1';

const FEEDBACK_TYPES: FeedbackType[] = [
  'Wrong Deadline / Info',
  'Design / Bug',
  'Feature Idea',
  'General',
];

function loadFeedbackEntries(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

function saveFeedbackEntries(entries: FeedbackEntry[]): void {
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

interface FeedbackPanelProps {
  initialType?: FeedbackType;
  initialSchemeName?: string;
  compactHeader?: boolean;
}

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({
  initialType,
  initialSchemeName = '',
  compactHeader = false,
}) => {
  const [feedbackType, setFeedbackType] = useState<FeedbackType | ''>(
    initialType && FEEDBACK_TYPES.includes(initialType) ? initialType : 'General'
  );
  const [rating, setRating] = useState<number>(0);
  const [message, setMessage] = useState('');
  const [schemeName, setSchemeName] = useState(initialSchemeName);
  const [contact, setContact] = useState('');
  const [error, setError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [entries, setEntries] = useState<FeedbackEntry[]>(() => loadFeedbackEntries());

  useEffect(() => {
    if (initialType && FEEDBACK_TYPES.includes(initialType)) {
      setFeedbackType(initialType);
    }
  }, [initialType]);

  useEffect(() => {
    if (initialSchemeName) {
      setSchemeName(initialSchemeName);
    }
  }, [initialSchemeName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedSuccess(false);

    if (!feedbackType) {
      setError('Please select a feedback type.');
      return;
    }
    const cleanMsg = message.trim();
    if (cleanMsg.length < 6) {
      setError('Please enter a short message (at least 6 characters).');
      return;
    }

    const newEntry: FeedbackEntry = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: feedbackType,
      rating: rating > 0 ? rating : undefined,
      message: cleanMsg,
      schemeName: schemeName.trim() || undefined,
      contact: contact.trim() || undefined,
      submittedAt: new Date().toISOString(),
    };

    const next = [newEntry, ...entries];
    setEntries(next);
    saveFeedbackEntries(next);

    setMessage('');
    setRating(0);
    setSchemeName('');
    setContact('');
    setSubmittedSuccess(true);
  };

  const handleDelete = (id: string) => {
    const next = entries.filter((item) => item.id !== id);
    setEntries(next);
    saveFeedbackEntries(next);
  };

  const getTypeBadgeClasses = (type: FeedbackType) => {
    if (type === 'Wrong Deadline / Info') return 'bg-red-50 text-red-700 border-red-200';
    if (type === 'Design / Bug') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (type === 'Feature Idea') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-blue-900">
            <MessageSquarePlus className="w-5 h-5 shrink-0" />
            <h2 className={`${compactHeader ? 'text-lg' : 'text-xl sm:text-2xl'} font-extrabold text-slate-900`}>
              Share Feedback or Report Wrong Info
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Spot an outdated deadline, confusing label, or bug? Let us know in under 30 seconds.
          </p>
        </div>

        {submittedSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Thank you! Your feedback has been saved.</strong>
              <span className="text-xs text-emerald-800">
                It is stored locally in your browser under &ldquo;Your Submitted Feedback&rdquo; below.
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Feedback Type Selector Buttons */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Feedback Type <span className="text-red-600">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {FEEDBACK_TYPES.map((type) => {
                const selected = feedbackType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setFeedbackType(type);
                      if (error) setError('');
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-blue-900 text-white border-blue-900 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Star Rating */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Rating <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(rating === star ? 0 : star)}
                  aria-label={`Rate ${star} out of 5 stars`}
                  className="p-1 rounded-lg hover:bg-amber-50 transition-colors focus:outline-none"
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      star <= rating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-xs font-semibold text-slate-600">{rating} / 5</span>
              )}
            </div>
          </div>

          {/* Message Textarea */}
          <div className="space-y-1.5">
            <label htmlFor="sc-feedback-message" className="block text-xs font-bold text-slate-700">
              Your Message <span className="text-red-600">*</span>
            </label>
            <textarea
              id="sc-feedback-message"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError('');
              }}
              placeholder="Tell us what felt confusing, outdated, or broken..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            />
          </div>

          {/* Optional Scheme Name & Contact Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="sc-feedback-scheme" className="block text-xs font-bold text-slate-700">
                Scheme Name <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="sc-feedback-scheme"
                type="text"
                value={schemeName}
                onChange={(e) => setSchemeName(e.target.value)}
                placeholder="e.g., Karnataka SSP Post-Matric"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sc-feedback-contact" className="block text-xs font-bold text-slate-700">
                Name / Email <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="sc-feedback-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Optional contact details"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              Submit Feedback
            </button>
          </div>
        </form>
      </div>

      {/* Submitted Feedback List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            Your Submitted Feedback ({entries.length})
          </h3>
          <span className="text-[11px] font-medium text-slate-500">Saved in this browser</span>
        </div>

        {entries.length === 0 ? (
          <p className="text-xs text-slate-500 py-5 text-center border border-dashed border-slate-200 rounded-xl">
            No feedback submitted yet. Share a suggestion or report an outdated deadline above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {entries.map((entry) => (
              <div key={entry.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className={`px-2 py-0.5 rounded-md border font-bold ${getTypeBadgeClasses(entry.type)}`}>
                      {entry.type}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                      Saved locally
                    </span>
                    {entry.rating && (
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {entry.rating}/5
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-slate-400 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {new Date(entry.submittedAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {entry.schemeName && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-900">
                      <Flag className="w-3 h-3 shrink-0" />
                      <span>Scheme: {entry.schemeName}</span>
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words">
                    {entry.message}
                  </p>

                  {entry.contact && (
                    <p className="text-[11px] text-slate-500">Submitted by: {entry.contact}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0"
                  title="Delete feedback"
                  aria-label="Delete feedback entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
