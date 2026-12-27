/**
 * SchemeConnect India - Dynamic Date-Aware Notification Engine
 *
 * Evaluates all notifications and scheme deadlines against the current system date,
 * separates active/upcoming alerts from expired/archived deadlines, deduplicates items,
 * sorts latest first, and reconciles read/unread state cleanly.
 */

import {
  DeadlineReminder,
  NotificationItem,
  NotificationStatus,
  SavedSchemeItem,
  Scheme,
  UserApplication,
} from '../types/index.ts';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const UPCOMING_WINDOW_DAYS = 45;
const CLOSING_SOON_DAYS = 14;
const RECENTLY_EXPIRED_WINDOW_DAYS = 45;

/**
 * Parses YYYY-MM-DD strings as local calendar midnight (avoiding UTC off-by-one shifts)
 * and falls back safely to standard Date parsing for full ISO timestamps.
 */
export function parseCalendarDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const parsed = new Date(year, month, day);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Computes exact whole-day difference from today's local calendar date to `targetDateStr`.
 * Returns `< 0` if the deadline has passed, `0` if today, `> 0` if upcoming.
 */
export function getDaysUntilDate(targetDateStr?: string, referenceDate: Date = new Date()): number | null {
  const target = parseCalendarDate(targetDateStr);
  if (!target) return null;
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);
}

/**
 * Formats a YYYY-MM-DD or ISO date string cleanly for notification display (e.g., "15 Dec 2026").
 */
export function formatNotificationDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parsed = parseCalendarDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function toTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (dateOnlyMatch) {
    return new Date(
      Number(dateOnlyMatch[1]),
      Number(dateOnlyMatch[2]) - 1,
      Number(dateOnlyMatch[3]),
      12,
      0,
      0
    ).getTime();
  }
  const ms = new Date(dateStr).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Evaluates a single notification against the current system date and linked scheme metadata.
 * Automatically marks passed deadlines as `expired` so they never show up as upcoming alerts.
 */
export function evaluateNotificationStatus(
  item: NotificationItem,
  schemeById: Map<string, Scheme>,
  referenceDate: Date = new Date()
): NotificationItem {
  const linkedScheme = item.relatedSchemeId ? schemeById.get(item.relatedSchemeId) : undefined;
  const effectiveDeadline =
    item.deadlineDate ||
    (item.type === 'deadline' ? linkedScheme?.applicationClosingDate : undefined);

  if (item.status === 'archived') {
    return { ...item, urgent: false, status: 'archived' };
  }

  if (effectiveDeadline) {
    const daysRemaining = getDaysUntilDate(effectiveDeadline, referenceDate);
    if (daysRemaining !== null) {
      if (daysRemaining < 0) {
        const expiredDays = Math.abs(daysRemaining);
        const expiredNote =
          item.type === 'deadline' && linkedScheme
            ? `${linkedScheme.name} application deadline passed on ${formatNotificationDate(effectiveDeadline)} (${expiredDays} ${expiredDays === 1 ? 'day' : 'days'} ago).`
            : item.message;

        return {
          ...item,
          deadlineDate: effectiveDeadline,
          title:
            item.type === 'deadline'
              ? item.title.replace(/^(Closing in \d+ Days?|Closes Today|Upcoming Deadline Alert)/i, 'Deadline Passed')
              : item.title,
          message: expiredNote,
          status: 'expired',
          urgent: false,
        };
      }

      if (item.type === 'new_scheme') {
        return {
          ...item,
          deadlineDate: effectiveDeadline,
          status: 'active',
          urgent: Boolean(item.urgent),
        };
      }

      if (daysRemaining <= CLOSING_SOON_DAYS) {
        return {
          ...item,
          deadlineDate: effectiveDeadline,
          status: 'closing_soon',
          urgent: true,
        };
      }

      return {
        ...item,
        deadlineDate: effectiveDeadline,
        status: 'upcoming',
        urgent: false,
      };
    }
  }

  const fallbackStatus: NotificationStatus =
    item.status === 'expired' ? 'expired' : item.status || 'active';

  return {
    ...item,
    status: fallbackStatus,
    urgent: fallbackStatus === 'expired' ? false : Boolean(item.urgent),
  };
}

export interface ReconciledNotifications {
  activeNotifications: NotificationItem[];
  expiredNotifications: NotificationItem[];
  allNotifications: NotificationItem[];
  unreadCount: number;
}

/**
 * Builds and reconciles the complete notification list from:
 * 1. Supabase `notifications` records (when available)
 * 2. Real user event notifications (application status changes, admin scheme updates, reminders)
 * 3. Live published schemes/scholarships (valid upcoming deadlines, active announcements, and separated expired deadlines)
 *
 * Guarantees:
 * - Zero hardcoded/fake demo notifications
 * - Automatic date checking against the current system date
 * - Expired deadlines separated from active/upcoming alerts
 * - Strict deduplication
 * - Latest notifications displayed first
 * - Accurate unread count over active notifications only
 */
export function buildReconciledNotifications(params: {
  supabaseNotifications: NotificationItem[];
  eventNotifications: NotificationItem[];
  schemes: Scheme[];
  savedSchemes: SavedSchemeItem[];
  applications: UserApplication[];
  deadlineReminders: DeadlineReminder[];
  readIds: Set<string>;
  referenceDate?: Date;
}): ReconciledNotifications {
  const {
    supabaseNotifications,
    eventNotifications,
    schemes,
    savedSchemes,
    applications,
    deadlineReminders,
    readIds,
    referenceDate = new Date(),
  } = params;

  const todayIso = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  )
    .toISOString()
    .slice(0, 10);

  const schemeById = new Map<string, Scheme>(schemes.map((s) => [s.id, s]));
  const savedSchemeIds = new Set(savedSchemes.map((s) => s.schemeId));
  const trackedSchemeIds = new Set(applications.map((a) => a.schemeId));
  const reminderBySchemeId = new Map(deadlineReminders.map((r) => [r.schemeId, r]));

  const dedupedById = new Map<string, NotificationItem>();
  const seenSemanticKeys = new Set<string>();

  const registerItem = (raw: NotificationItem) => {
    const evaluated = evaluateNotificationStatus(raw, schemeById, referenceDate);
    const isRead = evaluated.isRead || readIds.has(evaluated.id);
    const finalItem: NotificationItem = { ...evaluated, isRead };

    const semanticKey = finalItem.relatedSchemeId
      ? `${finalItem.type}:${finalItem.relatedSchemeId}:${finalItem.deadlineDate || ''}`
      : `${finalItem.type}:${finalItem.title.trim().toLowerCase()}:${finalItem.date.slice(0, 10)}`;

    if (dedupedById.has(finalItem.id) || seenSemanticKeys.has(semanticKey)) {
      return;
    }

    dedupedById.set(finalItem.id, finalItem);
    seenSemanticKeys.add(semanticKey);
  };

  // 1. Supabase database notifications (highest priority source of truth)
  for (const row of supabaseNotifications) {
    registerItem({ ...row, source: 'supabase' });
  }

  // 2. Real user-triggered event notifications (application updates, reminders, scheme changes)
  for (const eventItem of eventNotifications) {
    registerItem(eventItem);
  }

  // 3. Dynamic notifications from real published schemes/scholarships & active reminders
  const publishedSchemes = schemes.filter((s) => s.status === 'published');

  for (const scheme of publishedSchemes) {
    const daysToClose = getDaysUntilDate(scheme.applicationClosingDate, referenceDate);
    const hasReminder = reminderBySchemeId.has(scheme.id);
    const isUserInterested =
      hasReminder || savedSchemeIds.has(scheme.id) || trackedSchemeIds.has(scheme.id);

    if (daysToClose !== null) {
      if (daysToClose < 0) {
        // Expired deadline: never show as upcoming! Include only in separated Expired list
        // if the user bookmarked/tracked/set a reminder OR it expired recently.
        const daysExpired = Math.abs(daysToClose);
        if (isUserInterested || daysExpired <= RECENTLY_EXPIRED_WINDOW_DAYS) {
          registerItem({
            id: `notif_deadline_${scheme.id}_${scheme.applicationClosingDate}`,
            title: `Deadline Passed: ${scheme.shortName || scheme.name}`,
            message: `${scheme.name} closed on ${formatNotificationDate(scheme.applicationClosingDate)} (${daysExpired} ${daysExpired === 1 ? 'day' : 'days'} ago).`,
            type: 'deadline',
            relatedSchemeId: scheme.id,
            date: scheme.applicationClosingDate,
            deadlineDate: scheme.applicationClosingDate,
            status: 'expired',
            source: hasReminder ? 'reminder' : 'scheme',
            isRead: true,
            urgent: false,
          });
        }
      } else if (daysToClose <= CLOSING_SOON_DAYS) {
        const dayLabel =
          daysToClose === 0
            ? 'Closes Today'
            : daysToClose === 1
            ? 'Closing Tomorrow'
            : `Closing in ${daysToClose} Days`;

        registerItem({
          id: `notif_deadline_${scheme.id}_${scheme.applicationClosingDate}`,
          title: `${dayLabel}: ${scheme.shortName || scheme.name}`,
          message: `${scheme.name} closes on ${formatNotificationDate(scheme.applicationClosingDate)}. Submit your application on ${scheme.portalName} before the deadline.`,
          type: 'deadline',
          relatedSchemeId: scheme.id,
          date: todayIso,
          deadlineDate: scheme.applicationClosingDate,
          status: 'closing_soon',
          source: hasReminder ? 'reminder' : 'scheme',
          isRead: false,
          urgent: true,
        });
      } else if (daysToClose <= UPCOMING_WINDOW_DAYS || isUserInterested) {
        registerItem({
          id: `notif_deadline_${scheme.id}_${scheme.applicationClosingDate}`,
          title: `Upcoming Deadline: ${scheme.shortName || scheme.name}`,
          message: `${scheme.name} is open for applications until ${formatNotificationDate(scheme.applicationClosingDate)} (${daysToClose} days remaining).`,
          type: 'deadline',
          relatedSchemeId: scheme.id,
          date: scheme.lastVerifiedDate || todayIso,
          deadlineDate: scheme.applicationClosingDate,
          status: 'upcoming',
          source: hasReminder ? 'reminder' : 'scheme',
          isRead: false,
          urgent: false,
        });
      }
    }

    // Active scholarship / scheme announcements (only if scheme deadline has NOT expired)
    if (
      scheme.isNewlyAnnounced &&
      scheme.announcedNote &&
      (daysToClose === null || daysToClose >= 0)
    ) {
      registerItem({
        id: `notif_announced_${scheme.id}`,
        title: `Scheme Update: ${scheme.shortName || scheme.name}`,
        message: scheme.announcedNote,
        type: 'new_scheme',
        relatedSchemeId: scheme.id,
        date: scheme.lastVerifiedDate || todayIso,
        deadlineDate: scheme.applicationClosingDate,
        status: 'active',
        source: 'scheme',
        isRead: false,
        urgent: false,
      });
    }
  }

  const allItems = Array.from(dedupedById.values());

  const activeNotifications = allItems
    .filter((n) => n.status !== 'expired' && n.status !== 'archived')
    .sort((a, b) => {
      // Latest notifications first; if dates are equal, urgent/closing soon comes first
      const timeDiff = toTimestamp(b.date) - toTimestamp(a.date);
      if (timeDiff !== 0) return timeDiff;
      if (Boolean(b.urgent) !== Boolean(a.urgent)) return b.urgent ? 1 : -1;
      const aDays = getDaysUntilDate(a.deadlineDate, referenceDate) ?? 9999;
      const bDays = getDaysUntilDate(b.deadlineDate, referenceDate) ?? 9999;
      return aDays - bDays;
    });

  const expiredNotifications = allItems
    .filter((n) => n.status === 'expired' || n.status === 'archived')
    .sort((a, b) => {
      const aDate = toTimestamp(a.deadlineDate || a.date);
      const bDate = toTimestamp(b.deadlineDate || b.date);
      return bDate - aDate;
    });

  const unreadCount = activeNotifications.filter((n) => !n.isRead).length;

  return {
    activeNotifications,
    expiredNotifications,
    allNotifications: [...activeNotifications, ...expiredNotifications],
    unreadCount,
  };
}
