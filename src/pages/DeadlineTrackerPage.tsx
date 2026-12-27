/**
 * SchemeConnect India - Scholarship Deadline Tracker & Reminders Page
 * Displays opening and closing dates, clearly separates Expired vs Closing Soon vs Open,
 * lets students save scholarships and set backend-persisted deadline reminders.
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Bell,
  BellOff,
  Bookmark,
  ExternalLink,
  Search,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { useSchemes } from '../context/SchemeContext.tsx';
import {
  getDeadlineInfo,
  formatDisplayDate,
  getGoogleDeadlineSearchUrl,
  getGoogleUpdatesSearchUrl,
  OFFICIAL_GOV_PORTALS,
  safeExternalUrl,
} from '../utils/eligibilityEngine.ts';
import { Scheme } from '../types/index.ts';
import { SchemeDetailModal } from '../components/schemes/SchemeDetailModal.tsx';

type DeadlineFilter = 'all' | 'closing_soon' | 'open' | 'saved_reminded' | 'expired';

export const DeadlineTrackerPage: React.FC = () => {
  const {
    schemes,
    isSchemeSaved,
    toggleSaveScheme,
    getReminderBySchemeId,
    setDeadlineReminder,
    removeDeadlineReminder,
    refreshSchemeDeadline,
    refreshAllLiveDeadlines,
    refreshingDeadlineIds,
    isRefreshingAllDeadlines,
    lastLiveDeadlineCheck,
  } = useSchemes();

  const [filter, setFilter] = useState<DeadlineFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [reminderDaysMap, setReminderDaysMap] = useState<Record<string, number>>({});

  const enriched = useMemo(() => {
    return schemes
      .filter((s) => s.status === 'published')
      .map((scheme) => ({
        scheme,
        deadline: getDeadlineInfo(scheme.applicationStartDate, scheme.applicationClosingDate),
        saved: isSchemeSaved(scheme.id),
        reminder: getReminderBySchemeId(scheme.id),
      }))
      .sort((a, b) => {
        // Put active upcoming/closing-soon first, expired at bottom
        if (a.deadline.status === 'expired' && b.deadline.status !== 'expired') return 1;
        if (a.deadline.status !== 'expired' && b.deadline.status === 'expired') return -1;
        return a.deadline.daysRemaining - b.deadline.daysRemaining;
      });
  }, [schemes, isSchemeSaved, getReminderBySchemeId]);

  const counts = useMemo(
    () => ({
      all: enriched.length,
      closing_soon: enriched.filter((e) => e.deadline.status === 'closing_soon').length,
      open: enriched.filter((e) => e.deadline.status === 'open' || e.deadline.status === 'upcoming').length,
      saved_reminded: enriched.filter((e) => e.saved || Boolean(e.reminder)).length,
      expired: enriched.filter((e) => e.deadline.status === 'expired').length,
    }),
    [enriched]
  );

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (filter === 'closing_soon' && item.deadline.status !== 'closing_soon') return false;
      if (filter === 'open' && item.deadline.status !== 'open' && item.deadline.status !== 'upcoming') return false;
      if (filter === 'saved_reminded' && !item.saved && !item.reminder) return false;
      if (filter === 'expired' && item.deadline.status !== 'expired') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.scheme.name.toLowerCase().includes(q) ||
          item.scheme.portalName.toLowerCase().includes(q) ||
          (item.scheme.state || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enriched, filter, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
            <span>Student Tools</span>
            <span aria-hidden="true">/</span>
            <span className="text-blue-900 font-bold">Deadline Tracker</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Scholarship & Scheme Deadline Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Track official 2026–27 opening and closing dates dynamically, verify department-wise windows, and jump
            straight to official .gov.in portals.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
          {lastLiveDeadlineCheck && (
            <span className="text-[11px] text-slate-500 font-mono tabular-nums">
              Last live check: {formatDisplayDate(lastLiveDeadlineCheck.slice(0, 10))}
            </span>
          )}
          <button
            type="button"
            onClick={() => void refreshAllLiveDeadlines(true)}
            disabled={isRefreshingAllDeadlines}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingAllDeadlines ? 'animate-spin' : ''}`} />
            <span>{isRefreshingAllDeadlines ? 'Checking Live Dates…' : 'Refresh Live Deadlines'}</span>
          </button>
        </div>
      </div>

      {/* Search Official Gov Portals Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs">
        <span className="font-bold text-blue-950 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Search Official Gov Portals:</span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {OFFICIAL_GOV_PORTALS.map((portal) => (
            <a
              key={portal.url}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-900 hover:text-white text-blue-950 border border-blue-200 font-semibold transition-colors whitespace-nowrap"
            >
              <span>{portal.name}</span>
              <span className="text-[10px] opacity-70">({portal.badge})</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Closing Soon (≤7 days)</span>
          </div>
          <div className="text-2xl font-extrabold text-amber-700 font-mono tabular-nums">
            {counts.closing_soon}
          </div>
          <p className="text-[11px] text-slate-500">Immediate attention needed</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Open Now</span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums">
            {counts.open}
          </div>
          <p className="text-[11px] text-slate-500">Accepting online submissions</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-blue-800" />
            <span>Saved / Reminded</span>
          </div>
          <div className="text-2xl font-extrabold text-blue-900 font-mono tabular-nums">
            {counts.saved_reminded}
          </div>
          <p className="text-[11px] text-slate-500">Tracked in your dashboard</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            <span>Check Extension</span>
          </div>
          <div className="text-2xl font-extrabold text-red-700 font-mono tabular-nums">
            {counts.expired}
          </div>
          <p className="text-[11px] text-slate-500">Verify portal for extensions</p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'open', label: `Open Now (${counts.open})` },
                { id: 'closing_soon', label: `Closing Soon (≤7 days) (${counts.closing_soon})` },
                { id: 'expired', label: `Check Extension (${counts.expired})` },
                { id: 'all', label: `All (${counts.all})` },
                { id: 'saved_reminded', label: `Saved (${counts.saved_reminded})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scholarship or portal..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            />
          </div>
        </div>

        {searchQuery.trim() && (
          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-slate-500">Need the newest official circular?</span>
            <a
              href={getGoogleUpdatesSearchUrl(searchQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-blue-800 hover:text-blue-950 hover:underline"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search Google for latest updates on &lsquo;{searchQuery.trim()}&rsquo;</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Deadline Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-4">Scholarship / Scheme</th>
                <th className="p-4">Opening Date</th>
                <th className="p-4">Closing Date</th>
                <th className="p-4">Status</th>
                <th className="p-4">Reminder</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    No schemes match this deadline filter.
                  </td>
                </tr>
              ) : (
                filtered.map(({ scheme, deadline, saved, reminder }) => {
                  const selectedDays = reminderDaysMap[scheme.id] ?? reminder?.remindDaysBefore ?? 7;
                  const isExpired = deadline.status === 'expired';

                  return (
                    <tr
                      key={scheme.id}
                      className={`hover:bg-slate-50/70 transition-colors ${isExpired ? 'bg-slate-50/40' : ''}`}
                    >
                      <td className="p-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedScheme(scheme)}
                          className="font-bold text-slate-900 hover:text-blue-900 text-left leading-snug block"
                        >
                          {scheme.name}
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span>{scheme.level === 'State' ? scheme.state : scheme.level}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{scheme.portalName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                            <ShieldCheck className="w-3 h-3" />
                            Verified {scheme.lastVerifiedDate}
                          </span>
                          {scheme.deadlineVerifyFallback && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">Verify on Portal</span>
                            </>
                          )}
                        </div>
                        {scheme.departmentDeadlines && scheme.departmentDeadlines.length > 0 && (
                          <div className="mt-1.5 text-[10px] text-slate-600 space-y-0.5 border-l-2 border-amber-300 pl-2">
                            {scheme.departmentDeadlines.map((d) => (
                              <div key={d.department} className="flex items-center justify-between gap-2">
                                <span>{d.department}</span>
                                <span className="font-mono tabular-nums font-semibold">
                                  {formatDisplayDate(d.closingDate)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="p-4 font-mono tabular-nums text-slate-600 whitespace-nowrap align-top">
                        {formatDisplayDate(scheme.applicationStartDate)}
                      </td>

                      <td className="p-4 font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap align-top">
                        <div className="flex items-center gap-1.5">
                          <span>{formatDisplayDate(scheme.applicationClosingDate)}</span>
                          <button
                            type="button"
                            onClick={() => void refreshSchemeDeadline(scheme.id)}
                            disabled={refreshingDeadlineIds.includes(scheme.id)}
                            title="Refresh live deadline"
                            aria-label={`Refresh live deadline for ${scheme.name}`}
                            className="p-1 rounded text-slate-400 hover:text-blue-900 hover:bg-slate-100 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${refreshingDeadlineIds.includes(scheme.id) ? 'animate-spin text-blue-700' : ''}`}
                            />
                          </button>
                        </div>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {deadline.status === 'expired' ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{deadline.label}</span>
                          </span>
                        ) : deadline.status === 'closing_soon' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{deadline.label}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{deadline.label}</span>
                          </span>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {isExpired ? (
                          <span className="text-[11px] text-slate-400">Closed</span>
                        ) : reminder ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1">
                              <Bell className="w-3.5 h-3.5 text-blue-700" />
                              {reminder.remindDaysBefore}d before
                            </span>
                            <button
                              type="button"
                              onClick={() => removeDeadlineReminder(scheme.id)}
                              className="text-[11px] text-slate-500 hover:text-red-700 font-semibold"
                              title="Remove reminder"
                            >
                              <BellOff className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={selectedDays}
                              onChange={(e) =>
                                setReminderDaysMap((prev) => ({
                                  ...prev,
                                  [scheme.id]: Number(e.target.value),
                                }))
                              }
                              className="text-[11px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-700"
                              aria-label={`Reminder lead time for ${scheme.name}`}
                            >
                              <option value={1}>1d before</option>
                              <option value={3}>3d before</option>
                              <option value={7}>7d before</option>
                              <option value={14}>14d before</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => setDeadlineReminder(scheme, selectedDays)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold text-[11px] border border-blue-200 transition-colors"
                            >
                              Remind
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="p-4 text-right whitespace-nowrap align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleSaveScheme(scheme)}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              saved
                                ? 'bg-amber-50 border-amber-300 text-amber-700'
                                : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                            title={saved ? 'Saved in shortlist' : 'Save scholarship'}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-amber-500' : ''}`} />
                          </button>

                          <a
                            href={getGoogleDeadlineSearchUrl(scheme.name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-900 font-semibold text-[11px] transition-colors"
                            title="Check latest official date on Google"
                          >
                            <Search className="w-3 h-3" />
                            <span>Check Date</span>
                          </a>

                          <a
                            href={safeExternalUrl(scheme.officialUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition-colors ${
                              isExpired
                                ? 'bg-slate-800 hover:bg-slate-900 text-white'
                                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            }`}
                          >
                            <span>Apply Official</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SchemeDetailModal scheme={selectedScheme} onClose={() => setSelectedScheme(null)} />
    </div>
  );
};
