/**
 * SchemeConnect India - Scheme, Document Checklist, Comparison, Reminder & Verification Context
 * Syncs with Express backend APIs (/api/schemes, /api/checklists, /api/reminders) with offline localStorage resilience.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Scheme,
  SavedSchemeItem,
  UserApplication,
  NotificationItem,
  AuditLogItem,
  ApplicationStage,
  DocumentChecklistStore,
  DocumentStatus,
  DeadlineReminder,
  ToastMessage,
} from '../types/index.ts';
import { INITIAL_SCHEMES } from '../data/schemes.ts';
import { useAuth } from './AuthContext.tsx';
import { isSupabaseUserId } from '../lib/supabase.ts';
import {
  deleteSupabaseSavedScheme,
  fetchSupabaseApplications,
  fetchSupabaseNotifications,
  fetchSupabaseSavedSchemes,
  fetchSupabaseSchemes,
  insertSupabaseApplication,
  insertSupabaseSavedScheme,
  markAllSupabaseNotificationsRead,
  markSupabaseNotificationRead,
  updateSupabaseApplication,
} from '../lib/supabaseMappers.ts';
import {
  buildReconciledNotifications,
  formatNotificationDate,
  getDaysUntilDate,
} from '../utils/notificationEngine.ts';

interface SchemeContextType {
  schemes: Scheme[];
  savedSchemes: SavedSchemeItem[];
  applications: UserApplication[];
  notifications: NotificationItem[];
  expiredNotifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  documentChecklists: DocumentChecklistStore;
  deadlineReminders: DeadlineReminder[];
  compareIds: string[];
  toasts: ToastMessage[];

  // Scheme Management
  getSchemeById: (id: string) => Scheme | undefined;
  addScheme: (newScheme: Omit<Scheme, 'id' | 'viewsCount' | 'matchedCount'>) => Scheme;
  updateScheme: (id: string, updates: Partial<Scheme>) => void;
  verifySchemeNow: (id: string) => void;
  deleteScheme: (id: string) => void;
  toggleSchemeStatus: (id: string) => void;
  incrementSchemeView: (id: string) => void;
  resetSchemesToDefault: () => void;

  // Saved Schemes (Bookmarks)
  isSchemeSaved: (schemeId: string) => boolean;
  toggleSaveScheme: (scheme: Scheme, notes?: string) => void;
  removeSavedScheme: (schemeId: string) => void;

  // Application Tracker
  applyOrTrackScheme: (scheme: Scheme, initialStage?: ApplicationStage) => UserApplication;
  updateApplicationStage: (applicationId: string, stage: ApplicationStage, note?: string) => void;
  getApplicationBySchemeId: (schemeId: string) => UserApplication | undefined;

  // Smart Document Checklist
  getDocumentStatus: (schemeId: string, documentName: string) => DocumentStatus;
  toggleDocumentStatus: (schemeId: string, documentName: string, nextStatus?: DocumentStatus) => Promise<void>;
  getSchemeDocumentProgress: (scheme: Scheme) => { available: number; missing: number; total: number; percent: number };

  // Scholarship Comparison (up to 4)
  isSchemeInCompare: (schemeId: string) => boolean;
  toggleCompareScheme: (schemeId: string) => void;
  setCompareSchemes: (schemeIds: string[]) => void;
  clearCompare: () => void;

  // Deadline Tracker Reminders
  getReminderBySchemeId: (schemeId: string) => DeadlineReminder | undefined;
  setDeadlineReminder: (scheme: Scheme, remindDaysBefore: number, note?: string) => Promise<void>;
  removeDeadlineReminder: (schemeId: string) => Promise<void>;

  // Live Deadline Verification
  refreshSchemeDeadline: (schemeId: string) => Promise<void>;
  refreshAllLiveDeadlines: (force?: boolean) => Promise<void>;
  refreshingDeadlineIds: string[];
  isRefreshingAllDeadlines: boolean;
  lastLiveDeadlineCheck: string | null;

  // Notifications & Toasts
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  refreshNotifications: () => Promise<void>;
  isRefreshingNotifications: boolean;
  unreadNotificationsCount: number;
  showToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const SchemeContext = createContext<SchemeContextType | undefined>(undefined);

const DEFAULT_CHECKLISTS: DocumentChecklistStore = {
  'sch-post-matric-sc': {
    'Previous Class / Degree Marksheet': 'available',
    'Bank Account passbook seeded with Aadhaar (DBT active)': 'available',
  },
  'sch-karnataka-ssp': {
    'Karnataka Domicile / Study Certificate of minimum 7 years': 'available',
    'SSLC / PUC Registration Number': 'available',
    'Aadhaar Seeding Status with NPCI bank account': 'available',
  },
};

function safeSetStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted iframe storage errors
  }
}

function safeRemoveStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

function isValidStoredScheme(scheme: unknown): scheme is Scheme {
  if (!scheme || typeof scheme !== 'object') return false;
  const s = scheme as Partial<Scheme>;
  return (
    typeof s.id === 'string' &&
    s.id.length > 0 &&
    typeof s.name === 'string' &&
    Array.isArray(s.requiredDocuments) &&
    Boolean(s.eligibilityRules && typeof s.eligibilityRules === 'object')
  );
}

export const SchemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const activeUserId = user?.id || 'usr_student_rahul';

  // Toast messages
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 1. Schemes Catalog
  const [schemes, setSchemes] = useState<Scheme[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_schemes');
      if (!stored) return INITIAL_SCHEMES;
      const parsed: unknown = JSON.parse(stored);
      if (!Array.isArray(parsed)) return INITIAL_SCHEMES;
      const initialMap = new Map(INITIAL_SCHEMES.map((s) => [s.id, s]));
      const enriched = parsed.filter(isValidStoredScheme).map((s) => {
        const seed = initialMap.get(s.id);
        if (!seed) return s;
        return {
          ...seed,
          ...s,
          farmerTags: s.farmerTags ?? seed.farmerTags,
          isNewlyAnnounced: s.isNewlyAnnounced ?? seed.isNewlyAnnounced,
          announcedNote: s.announcedNote ?? seed.announcedNote,
          kannadaName: s.kannadaName ?? seed.kannadaName,
          kannadaDepartment: s.kannadaDepartment ?? seed.kannadaDepartment,
          kannadaBenefits: s.kannadaBenefits ?? seed.kannadaBenefits,
          kannadaSummary: s.kannadaSummary ?? seed.kannadaSummary,
          applicableCrops: s.applicableCrops ?? seed.applicableCrops,
          eligibleFarmerCategories: s.eligibleFarmerCategories ?? seed.eligibleFarmerCategories,
          departmentDeadlines:
            seed.lastVerifiedDate > (s.lastVerifiedDate || '')
              ? seed.departmentDeadlines
              : s.departmentDeadlines ?? seed.departmentDeadlines,
          deadlineNote:
            seed.lastVerifiedDate > (s.lastVerifiedDate || '')
              ? seed.deadlineNote
              : s.deadlineNote ?? seed.deadlineNote,
          applicationClosingDate:
            seed.lastVerifiedDate > (s.lastVerifiedDate || '')
              ? seed.applicationClosingDate
              : s.applicationClosingDate,
          officialUrl:
            seed.lastVerifiedDate > (s.lastVerifiedDate || '')
              ? seed.officialUrl
              : s.officialUrl,
          lastVerifiedDate:
            seed.lastVerifiedDate > (s.lastVerifiedDate || '')
              ? seed.lastVerifiedDate
              : s.lastVerifiedDate,
        };
      });
      const existingIds = new Set(enriched.map((s) => s.id));
      const missingInitial = INITIAL_SCHEMES.filter((s) => !existingIds.has(s.id));
      return [...enriched, ...missingInitial];
    } catch {
      return INITIAL_SCHEMES;
    }
  });

  useEffect(() => {
    safeSetStorage('schemeconnect_schemes', schemes);
  }, [schemes]);

  // 2. Saved Schemes
  const [savedSchemes, setSavedSchemes] = useState<SavedSchemeItem[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_saved');
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (item): item is SavedSchemeItem =>
              Boolean(item && typeof item === 'object' && typeof (item as SavedSchemeItem).schemeId === 'string' && isValidStoredScheme((item as SavedSchemeItem).scheme))
          );
        }
      }
      return [
        {
          id: 'saved_1',
          userId: 'usr_student_rahul',
          schemeId: 'sch-post-matric-sc',
          scheme: INITIAL_SCHEMES[0],
          savedAt: '2026-10-10T12:00:00Z',
          notes: 'Need to get caste validity certificate from Tahsildar before applying',
        },
        {
          id: 'saved_2',
          userId: 'usr_student_rahul',
          schemeId: 'sch-karnataka-ssp',
          scheme: INITIAL_SCHEMES[2],
          savedAt: '2026-10-11T14:30:00Z',
          notes: 'SSP portal closes on 30 Nov',
        },
      ];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    safeSetStorage('schemeconnect_saved', savedSchemes);
  }, [savedSchemes]);

  // 3. User Applications
  const [applications, setApplications] = useState<UserApplication[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_apps');
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (item): item is UserApplication =>
              Boolean(
                item &&
                  typeof item === 'object' &&
                  typeof (item as UserApplication).schemeId === 'string' &&
                  isValidStoredScheme((item as UserApplication).scheme) &&
                  Array.isArray((item as UserApplication).timeline)
              )
          );
        }
      }
      return [
        {
          id: 'app_1',
          userId: 'usr_student_rahul',
          schemeId: 'sch-karnataka-ssp',
          scheme: INITIAL_SCHEMES[2],
          applicationNumber: 'SSP/2026-27/KA-883492',
          stage: 'Scrutiny / Verification',
          appliedDate: '2026-10-12T11:00:00Z',
          lastUpdatedDate: '2026-10-24T16:00:00Z',
          remarks: 'e-Attestation verified by college. Forwarded to Taluk Social Welfare Officer.',
          timeline: [
            {
              stage: 'Bookmarked',
              date: '2026-10-10T14:00:00Z',
              note: 'Scheme identified via SchemeConnect eligibility check.',
            },
            {
              stage: 'Documents Prepared',
              date: '2026-10-11T16:00:00Z',
              note: 'Caste & Income RD certificate fetched from Nadakacheri.',
            },
            {
              stage: 'Applied Online',
              date: '2026-10-12T11:00:00Z',
              note: 'Application submitted on official Karnataka SSP portal.',
            },
            {
              stage: 'Scrutiny / Verification',
              date: '2026-10-24T16:00:00Z',
              note: 'College principal nodal officer approved fee waiver.',
            },
          ],
        },
      ];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    safeSetStorage('schemeconnect_apps', applications);
  }, [applications]);

  // 4. Smart Document Checklists (Synced with Backend + localStorage)
  const [documentChecklists, setDocumentChecklists] = useState<DocumentChecklistStore>(() => {
    try {
      const stored = localStorage.getItem(`schemeconnect_checklists_${activeUserId}`);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as DocumentChecklistStore;
        }
      }
      return DEFAULT_CHECKLISTS;
    } catch {
      return DEFAULT_CHECKLISTS;
    }
  });

  useEffect(() => {
    safeSetStorage(`schemeconnect_checklists_${activeUserId}`, documentChecklists);
  }, [documentChecklists, activeUserId]);

  // 5. Scholarship Comparison List (up to 4 schemes)
  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_compare');
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string').slice(0, 4);
        }
      }
      return ['sch-post-matric-sc', 'sch-karnataka-ssp'];
    } catch {
      return ['sch-post-matric-sc', 'sch-karnataka-ssp'];
    }
  });

  const compareIdsRef = useRef<string[]>(compareIds);
  compareIdsRef.current = compareIds;

  useEffect(() => {
    safeSetStorage('schemeconnect_compare', compareIds);
  }, [compareIds]);

  // 6. Deadline Reminders (Synced with Backend + localStorage)
  const [deadlineReminders, setDeadlineReminders] = useState<DeadlineReminder[]>(() => {
    try {
      const stored = localStorage.getItem(`schemeconnect_reminders_${activeUserId}`);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
      return [
        {
          id: 'rem_init_1',
          userId: 'usr_student_rahul',
          schemeId: 'sch-karnataka-ssp',
          remindDaysBefore: 7,
          createdAt: '2026-11-10T09:00:00Z',
          note: 'Complete college e-Attestation before closing date',
        },
      ];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    safeSetStorage(`schemeconnect_reminders_${activeUserId}`, deadlineReminders);
  }, [deadlineReminders, activeUserId]);

  // Hydrate live data from Supabase & Express backend on mount / user switch
  useEffect(() => {
    let cancelled = false;
    const isSupabaseUser = isSupabaseUserId(user?.id);

    // Immediately load the switched user's local cache so previous user's items never bleed through
    try {
      const storedChecklists = localStorage.getItem(`schemeconnect_checklists_${activeUserId}`);
      setDocumentChecklists(
        storedChecklists
          ? JSON.parse(storedChecklists)
          : activeUserId === 'usr_student_rahul'
          ? DEFAULT_CHECKLISTS
          : {}
      );
    } catch {
      setDocumentChecklists(activeUserId === 'usr_student_rahul' ? DEFAULT_CHECKLISTS : {});
    }

    try {
      const storedReminders = localStorage.getItem(`schemeconnect_reminders_${activeUserId}`);
      setDeadlineReminders(storedReminders ? JSON.parse(storedReminders) : []);
    } catch {
      setDeadlineReminders([]);
    }

    if (isSupabaseUser) {
      // Clear local demo defaults until this Supabase user's rows load
      setSavedSchemes([]);
      setApplications([]);
    }

    async function hydrateFromSources() {
      let resolvedCatalog: Scheme[] = INITIAL_SCHEMES;

      // 1. Fetch schemes from Supabase `schemes` table first, falling back to Express API / seed catalog
      try {
        const sbSchemes = await fetchSupabaseSchemes();
        if (!cancelled && sbSchemes && sbSchemes.length > 0) {
          const seedMap = new Map(INITIAL_SCHEMES.map((s) => [s.id, s]));
          const reconciled = sbSchemes.map((s) => {
            const seed = seedMap.get(s.id);
            if (!seed) return s;
            const seedNewer = seed.lastVerifiedDate > (s.lastVerifiedDate || '');
            return {
              ...s,
              departmentDeadlines: seedNewer ? seed.departmentDeadlines : s.departmentDeadlines ?? seed.departmentDeadlines,
              deadlineNote: seedNewer ? seed.deadlineNote : s.deadlineNote ?? seed.deadlineNote,
              applicationClosingDate: seedNewer ? seed.applicationClosingDate : s.applicationClosingDate,
              officialUrl: seedNewer ? seed.officialUrl : s.officialUrl,
              lastVerifiedDate: seedNewer ? seed.lastVerifiedDate : s.lastVerifiedDate,
            };
          });
          resolvedCatalog = reconciled;
          setSchemes(reconciled);
        } else {
          const schemesRes = await fetch('/api/schemes');
          if (!cancelled && schemesRes.ok) {
            const data = await schemesRes.json();
            if (Array.isArray(data.schemes) && data.schemes.length > 0) {
              resolvedCatalog = data.schemes;
              setSchemes(data.schemes);
            }
          }
        }
      } catch {
        // Keep cached / default schemes if offline
      }

      // 2. For authenticated Supabase users, fetch saved_schemes & applications under RLS
      if (isSupabaseUser && user?.id) {
        try {
          const [sbSaved, sbApps] = await Promise.all([
            fetchSupabaseSavedSchemes(user.id, resolvedCatalog),
            fetchSupabaseApplications(user.id, resolvedCatalog),
          ]);
          if (!cancelled) {
            if (sbSaved !== null) setSavedSchemes(sbSaved);
            if (sbApps !== null) setApplications(sbApps);
          }
        } catch {
          // Keep current state if query fails
        }
      }

      // 3. Hydrate document checklists and deadline reminders from Express API
      try {
        const [checklistRes, remindersRes] = await Promise.all([
          fetch(`/api/checklists?userId=${encodeURIComponent(activeUserId)}`),
          fetch(`/api/reminders?userId=${encodeURIComponent(activeUserId)}`),
        ]);
        if (cancelled) return;

        if (checklistRes.ok) {
          const data = await checklistRes.json();
          if (data.checklists && typeof data.checklists === 'object') {
            setDocumentChecklists(data.checklists);
          }
        }
        if (remindersRes.ok) {
          const data = await remindersRes.json();
          if (Array.isArray(data.reminders)) {
            setDeadlineReminders(data.reminders);
          }
        }
      } catch {
        // Offline or preview fallback — local state stays active
      }
    }

    void hydrateFromSources();
    return () => {
      cancelled = true;
    };
  }, [activeUserId, user?.id]);

  // 7. Dynamic Date-Aware Notifications (Supabase + Live Schemes/Applications/Reminders)
  const [supabaseNotifications, setSupabaseNotifications] = useState<NotificationItem[]>([]);
  const [isRefreshingNotifications, setIsRefreshingNotifications] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const [eventNotifications, setEventNotifications] = useState<NotificationItem[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_event_notifications');
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('schemeconnect_read_notifications');
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('schemeconnect_event_notifications', JSON.stringify(eventNotifications.slice(0, 50)));
    } catch {}
  }, [eventNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem('schemeconnect_read_notifications', JSON.stringify(readNotificationIds.slice(-300)));
    } catch {}
  }, [readNotificationIds]);

  const upsertEventNotification = useCallback((item: NotificationItem) => {
    setEventNotifications((prev) => [item, ...prev.filter((n) => n.id !== item.id)].slice(0, 50));
    if (!item.isRead) {
      setReadNotificationIds((prev) => prev.filter((id) => id !== item.id));
    }
  }, []);

  const isRefreshingNotificationsRef = useRef(false);
  const lastAutoRefreshAtRef = useRef(0);

  const runNotificationRefresh = useCallback(
    async (manual: boolean) => {
      if (isRefreshingNotificationsRef.current) return;
      const now = Date.now();
      if (!manual && now - lastAutoRefreshAtRef.current < 5_000) {
        setNowTick(now);
        return;
      }

      isRefreshingNotificationsRef.current = true;
      lastAutoRefreshAtRef.current = now;
      setIsRefreshingNotifications(true);
      try {
        const sbUserId = isSupabaseUserId(user?.id) ? user.id : undefined;
        // On automatic mount/focus, avoid duplicating fetchSupabaseSchemes (already hydrated in hydrateFromSources)
        const [remoteNotifications, remoteSchemes] = await Promise.all([
          fetchSupabaseNotifications(sbUserId, manual).catch(() => null),
          manual ? fetchSupabaseSchemes(true).catch(() => null) : Promise.resolve(null),
        ]);
        if (remoteNotifications) {
          setSupabaseNotifications(remoteNotifications);
        }
        if (remoteSchemes && remoteSchemes.length > 0) {
          setSchemes(remoteSchemes);
        }
      } finally {
        setNowTick(Date.now());
        isRefreshingNotificationsRef.current = false;
        setIsRefreshingNotifications(false);
      }
    },
    [user?.id]
  );

  const refreshNotifications = useCallback(async () => {
    await runNotificationRefresh(true);
  }, [runNotificationRefresh]);

  // Auto-refresh notifications on website open, tab focus/visibility (throttled), and every 60s for automatic date checking
  useEffect(() => {
    void runNotificationRefresh(false);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void runNotificationRefresh(false);
      }
    };

    const intervalId = window.setInterval(() => {
      setNowTick(Date.now());
    }, 60_000);

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [runNotificationRefresh]);

  const reconciledNotifications = useMemo(() => {
    return buildReconciledNotifications({
      supabaseNotifications,
      eventNotifications,
      schemes,
      savedSchemes,
      applications,
      deadlineReminders,
      readIds: new Set(readNotificationIds),
      referenceDate: new Date(nowTick),
    });
  }, [
    supabaseNotifications,
    eventNotifications,
    schemes,
    savedSchemes,
    applications,
    deadlineReminders,
    readNotificationIds,
    nowTick,
  ]);

  const notifications = reconciledNotifications.activeNotifications;
  const expiredNotifications = reconciledNotifications.expiredNotifications;

  // 8. Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([
    {
      id: 'log_1',
      timestamp: '2026-10-01T09:00:00Z',
      adminEmail: 'superadmin@schemeconnect.gov.in',
      action: 'SYSTEM_SEED',
      details: 'Initialized 17 certified Central, State & CSR schemes repository.',
    },
    {
      id: 'log_2',
      timestamp: '2026-10-15T14:20:00Z',
      adminEmail: 'nodal.officer@schemeconnect.gov.in',
      action: 'SCHEME_UPDATED',
      details: 'Updated deadline for Karnataka State Scholarship Portal Post-Matric scheme.',
      targetId: 'sch-karnataka-ssp',
    },
  ]);

  const addAuditLog = (action: AuditLogItem['action'], details: string, targetId?: string) => {
    const newLog: AuditLogItem = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      adminEmail: user?.email || 'admin@schemeconnect.gov.in',
      action,
      details,
      targetId,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // --- Scheme Management Methods ---
  const getSchemeById = useCallback(
    (id: string): Scheme | undefined => schemes.find((s) => s.id === id),
    [schemes]
  );

  const addScheme = (newSchemeData: Omit<Scheme, 'id' | 'viewsCount' | 'matchedCount'>): Scheme => {
    const id = `sch-${Date.now()}`;
    const createdScheme: Scheme = {
      ...newSchemeData,
      id,
      viewsCount: 0,
      matchedCount: 0,
    };
    setSchemes((prev) => [createdScheme, ...prev]);
    addAuditLog('SCHEME_CREATED', `Published new scheme: "${createdScheme.name}"`, id);

    if (createdScheme.status === 'published') {
      const daysToClose = getDaysUntilDate(createdScheme.applicationClosingDate);
      if (daysToClose === null || daysToClose >= 0) {
        upsertEventNotification({
          id: `notif_new_scheme_${createdScheme.id}`,
          title: `New Scheme Added: ${createdScheme.shortName || createdScheme.name}`,
          message: `${createdScheme.name} is now open for applications until ${formatNotificationDate(createdScheme.applicationClosingDate)}.`,
          type: 'new_scheme',
          relatedSchemeId: createdScheme.id,
          date: new Date().toISOString(),
          deadlineDate: createdScheme.applicationClosingDate,
          status: 'active',
          source: 'scheme',
          isRead: false,
          urgent: false,
        });
      }
    }

    fetch('/api/schemes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
      body: JSON.stringify(createdScheme),
    }).catch(() => {});

    showToast('success', `Scheme "${createdScheme.shortName || createdScheme.name}" added and verified.`);
    return createdScheme;
  };

  const updateScheme = (id: string, updates: Partial<Scheme>) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const existing = schemes.find((s) => s.id === id);
    setSchemes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates, lastVerifiedDate: updates.lastVerifiedDate || todayStr } : s))
    );
    addAuditLog('SCHEME_UPDATED', `Updated configuration for scheme ID: ${id}`, id);

    if (existing && (updates.applicationClosingDate || updates.announcedNote)) {
      const nextClosingDate = updates.applicationClosingDate || existing.applicationClosingDate;
      const daysToClose = getDaysUntilDate(nextClosingDate);
      if (daysToClose === null || daysToClose >= 0) {
        upsertEventNotification({
          id: `notif_scheme_update_${id}_${todayStr}`,
          title: `Scheme Updated: ${updates.shortName || existing.shortName || existing.name}`,
          message: updates.announcedNote
            ? updates.announcedNote
            : `${existing.name} closing date updated to ${formatNotificationDate(nextClosingDate)}.`,
          type: 'new_scheme',
          relatedSchemeId: id,
          date: new Date().toISOString(),
          deadlineDate: nextClosingDate,
          status: 'active',
          source: 'scheme',
          isRead: false,
          urgent: false,
        });
      }
    }

    fetch(`/api/schemes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
      body: JSON.stringify({ ...updates, lastVerifiedDate: updates.lastVerifiedDate || todayStr }),
    }).catch(() => {});

    showToast('success', 'Scheme details and verification date updated.');
  };

  const verifySchemeNow = (id: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const target = schemes.find((s) => s.id === id);
    setSchemes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, verificationStatus: 'verified', lastVerifiedDate: todayStr } : s))
    );
    addAuditLog('SCHEME_VERIFIED', `Re-verified official source & portal for "${target?.name || id}"`, id);

    fetch(`/api/schemes/${encodeURIComponent(id)}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
    }).catch(() => {});

    showToast('success', `Verified "${target?.shortName || target?.name || 'Scheme'}" as of today.`);
  };

  const deleteScheme = (id: string) => {
    const scheme = schemes.find((s) => s.id === id);
    setSchemes((prev) => prev.filter((s) => s.id !== id));
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
    addAuditLog('SCHEME_DELETED', `Deleted scheme: "${scheme?.name || id}"`, id);

    fetch(`/api/schemes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
    }).catch(() => {});

    showToast('info', `Removed "${scheme?.shortName || scheme?.name || 'scheme'}".`);
  };

  const toggleSchemeStatus = (id: string) => {
    const target = schemes.find((s) => s.id === id);
    if (!target) return;
    const nextStatus = target.status === 'published' ? 'draft' : 'published';

    setSchemes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s))
    );
    addAuditLog('SCHEME_UPDATED', `Toggled status to ${nextStatus} for: "${target.name}"`, id);

    fetch(`/api/schemes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
      body: JSON.stringify({ status: nextStatus }),
    }).catch(() => {});

    showToast('info', `"${target.shortName || target.name}" marked as ${nextStatus}.`);
  };

  const incrementSchemeView = (id: string) => {
    setSchemes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, viewsCount: (s.viewsCount || 0) + 1 } : s))
    );
  };

  const resetSchemesToDefault = () => {
    setSchemes(INITIAL_SCHEMES);
    safeRemoveStorage('schemeconnect_schemes');
    addAuditLog('SYSTEM_SEED', 'Reset catalog to original verified Central & State schemes.');

    fetch('/api/schemes/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-email': user?.email || 'admin@schemeconnect.gov.in',
      },
    }).catch(() => {});

    showToast('info', 'Catalog reset to verified default schemes.');
  };

  // --- Saved Schemes Methods (Synced with Supabase `saved_schemes`) ---
  const isSchemeSaved = useCallback(
    (schemeId: string): boolean => savedSchemes.some((item) => item.schemeId === schemeId),
    [savedSchemes]
  );

  const toggleSaveScheme = (scheme: Scheme, notes?: string) => {
    const existing = savedSchemes.find((item) => item.schemeId === scheme.id);
    const supabaseUserId = isSupabaseUserId(user?.id) ? user.id : null;

    if (existing) {
      setSavedSchemes((prev) => prev.filter((item) => item.schemeId !== scheme.id));
      if (supabaseUserId) {
        void deleteSupabaseSavedScheme(supabaseUserId, scheme.id)
          .then(({ error }) => {
            if (error) {
              showToast('error', `Could not remove saved scheme: ${error.message}`);
            }
          })
          .catch(() => {});
      }
      showToast('info', `Removed "${scheme.shortName || scheme.name}" from saved schemes.`);
    } else {
      const tempId = `saved_${Date.now()}`;
      const newItem: SavedSchemeItem = {
        id: tempId,
        userId: activeUserId,
        schemeId: scheme.id,
        scheme,
        savedAt: new Date().toISOString(),
        notes,
      };
      setSavedSchemes((prev) => [newItem, ...prev]);
      if (supabaseUserId) {
        void insertSupabaseSavedScheme(supabaseUserId, scheme.id, notes)
          .then(({ id, error }) => {
            if (error) {
              showToast('error', `Could not sync saved scheme: ${error.message}`);
            } else if (id) {
              setSavedSchemes((prev) =>
                prev.map((item) => (item.id === tempId ? { ...item, id } : item))
              );
            }
          })
          .catch(() => {});
      }
      showToast('success', `Saved "${scheme.shortName || scheme.name}" to your shortlist.`);
    }
  };

  const removeSavedScheme = (schemeId: string) => {
    setSavedSchemes((prev) => prev.filter((item) => item.schemeId !== schemeId));
    if (isSupabaseUserId(user?.id)) {
      void deleteSupabaseSavedScheme(user.id, schemeId).catch(() => {});
    }
  };

  // --- Application Tracker Methods (Synced with Supabase `applications`) ---
  const applyOrTrackScheme = (scheme: Scheme, initialStage: ApplicationStage = 'Bookmarked'): UserApplication => {
    const existing = applications.find((app) => app.schemeId === scheme.id);
    if (existing) return existing;

    const tempId = `app_${Date.now()}`;
    const newApp: UserApplication = {
      id: tempId,
      userId: activeUserId,
      schemeId: scheme.id,
      scheme,
      stage: initialStage,
      appliedDate: new Date().toISOString(),
      lastUpdatedDate: new Date().toISOString(),
      remarks: 'Application tracking started via SchemeConnect India',
      timeline: [
        {
          stage: initialStage,
          date: new Date().toISOString(),
          note: 'Started tracking application progress.',
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);

    if (isSupabaseUserId(user?.id)) {
      void insertSupabaseApplication(user.id, newApp)
        .then(({ id, error }) => {
          if (error) {
            showToast('error', `Could not save application to database: ${error.message}`);
          } else if (id) {
            setApplications((prev) =>
              prev.map((item) => (item.id === tempId ? { ...item, id } : item))
            );
          }
        })
        .catch(() => {});
    }

    showToast('success', `Now tracking "${scheme.shortName || scheme.name}" in Applications.`);
    return newApp;
  };

  const updateApplicationStage = (applicationId: string, stage: ApplicationStage, note?: string) => {
    const targetApp = applications.find((a) => a.id === applicationId);
    const newTimelineItem = {
      stage,
      date: new Date().toISOString(),
      note: note || `Stage updated to ${stage}`,
    };
    const nextTimeline = targetApp ? [...targetApp.timeline, newTimelineItem] : [newTimelineItem];
    const nextRemarks = note || targetApp?.remarks;

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === applicationId) {
          return {
            ...app,
            stage,
            lastUpdatedDate: new Date().toISOString(),
            remarks: note || app.remarks,
            timeline: [...app.timeline, newTimelineItem],
          };
        }
        return app;
      })
    );

    if (isSupabaseUserId(user?.id) && targetApp) {
      void updateSupabaseApplication(
        user.id,
        applicationId,
        targetApp.schemeId,
        stage,
        nextRemarks,
        nextTimeline
      )
        .then(({ error }) => {
          if (error) {
            showToast('error', `Could not update application in database: ${error.message}`);
          }
        })
        .catch(() => {});
    }

    if (targetApp) {
      upsertEventNotification({
        id: `notif_app_${targetApp.schemeId}_${stage.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        title: `Application Status Updated`,
        message: `${targetApp.scheme.shortName || targetApp.scheme.name} moved to "${stage}"${note ? ` — ${note}` : ''}.`,
        type: 'status_update',
        relatedSchemeId: targetApp.schemeId,
        date: new Date().toISOString(),
        status: 'active',
        source: 'application',
        isRead: false,
        urgent: stage === 'Approved & Sanctioned' || stage === 'Disbursed',
      });
    }

    showToast('success', `Application stage updated to "${stage}".`);
  };

  const getApplicationBySchemeId = useCallback(
    (schemeId: string): UserApplication | undefined => applications.find((app) => app.schemeId === schemeId),
    [applications]
  );

  // --- Smart Document Checklist Methods ---
  const getDocumentStatus = useCallback(
    (schemeId: string, documentName: string): DocumentStatus =>
      documentChecklists[schemeId]?.[documentName] === 'available' ? 'available' : 'missing',
    [documentChecklists]
  );

  const toggleDocumentStatus = async (
    schemeId: string,
    documentName: string,
    explicitStatus?: DocumentStatus
  ) => {
    const current = getDocumentStatus(schemeId, documentName);
    const nextStatus: DocumentStatus = explicitStatus ?? (current === 'available' ? 'missing' : 'available');

    // Optimistic update
    setDocumentChecklists((prev) => ({
      ...prev,
      [schemeId]: {
        ...(prev[schemeId] || {}),
        [documentName]: nextStatus,
      },
    }));

    try {
      const res = await fetch(`/api/checklists/${encodeURIComponent(schemeId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUserId,
          documentName,
          status: nextStatus,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        showToast('error', errData.error || 'Could not save document status to server.');
      } else {
        showToast(
          'success',
          nextStatus === 'available'
            ? 'Document marked Available & saved.'
            : 'Document marked Missing & saved.'
        );
      }
    } catch {
      showToast('info', 'Saved document checklist locally.');
    }
  };

  const getSchemeDocumentProgress = useCallback(
    (scheme: Scheme) => {
      const docs = Array.isArray(scheme.requiredDocuments) ? scheme.requiredDocuments : [];
      const total = docs.length;
      if (total === 0) return { available: 0, missing: 0, total: 0, percent: 100 };
      const available = docs.filter((doc) => getDocumentStatus(scheme.id, doc) === 'available').length;
      return {
        available,
        missing: total - available,
        total,
        percent: Math.round((available / total) * 100),
      };
    },
    [getDocumentStatus]
  );

  // --- Scholarship Comparison Methods ---
  const isSchemeInCompare = useCallback(
    (schemeId: string): boolean => compareIds.includes(schemeId),
    [compareIds]
  );

  const toggleCompareScheme = useCallback(
    (schemeId: string) => {
      const target = schemes.find((s) => s.id === schemeId);
      const current = compareIdsRef.current;
      if (current.includes(schemeId)) {
        const next = current.filter((id) => id !== schemeId);
        compareIdsRef.current = next;
        setCompareIds(next);
        showToast('info', `Removed "${target?.shortName || target?.name || 'scheme'}" from comparison.`);
        return;
      }
      if (current.length >= 4) {
        showToast('error', 'You can compare up to 4 scholarships at a time. Remove one to add another.');
        return;
      }
      const next = [...current, schemeId];
      compareIdsRef.current = next;
      setCompareIds(next);
      showToast('success', `Added "${target?.shortName || target?.name || 'scheme'}" to Compare (${next.length}/4).`);
    },
    [schemes, showToast]
  );

  const setCompareSchemes = useCallback(
    (schemeIds: string[]) => {
      const validIds = Array.from(new Set(schemeIds))
        .filter((id) => schemes.some((s) => s.id === id))
        .slice(0, 4);
      compareIdsRef.current = validIds;
      setCompareIds(validIds);
      if (validIds.length > 0) {
        showToast('success', `Loaded ${validIds.length} scholarships for side-by-side comparison.`);
      }
    },
    [schemes, showToast]
  );

  const clearCompare = useCallback(() => {
    compareIdsRef.current = [];
    setCompareIds([]);
    showToast('info', 'Cleared scholarship comparison list.');
  }, [showToast]);

  // --- Deadline Tracker Reminders ---
  const getReminderBySchemeId = useCallback(
    (schemeId: string): DeadlineReminder | undefined => deadlineReminders.find((r) => r.schemeId === schemeId),
    [deadlineReminders]
  );

  const setDeadlineReminder = async (scheme: Scheme, remindDaysBefore: number, note?: string) => {
    const optimistic: DeadlineReminder = {
      id: `rem_${Date.now()}`,
      userId: activeUserId,
      schemeId: scheme.id,
      remindDaysBefore,
      createdAt: new Date().toISOString(),
      note,
    };

    setDeadlineReminders((prev) => [
      optimistic,
      ...prev.filter((r) => r.schemeId !== scheme.id),
    ]);

    // Also ensure scheme is saved if setting a reminder
    if (!isSchemeSaved(scheme.id)) {
      const savedItem: SavedSchemeItem = {
        id: `saved_${Date.now()}`,
        userId: activeUserId,
        schemeId: scheme.id,
        scheme,
        savedAt: new Date().toISOString(),
        notes: note || `Reminder set: ${remindDaysBefore} days before closing`,
      };
      setSavedSchemes((prev) => [savedItem, ...prev]);
    }

    // Add or update a deduplicated reminder notification only if deadline has not passed
    const daysToClose = getDaysUntilDate(scheme.applicationClosingDate);
    if (daysToClose === null || daysToClose >= 0) {
      upsertEventNotification({
        id: `notif_rem_${scheme.id}`,
        title: `Reminder Active: ${scheme.shortName || scheme.name}`,
        message: `You will be reminded ${remindDaysBefore} day(s) before the closing date (${formatNotificationDate(
          scheme.applicationClosingDate
        )}).`,
        type: 'deadline',
        relatedSchemeId: scheme.id,
        date: new Date().toISOString(),
        deadlineDate: scheme.applicationClosingDate,
        status: daysToClose !== null && daysToClose <= 14 ? 'closing_soon' : 'upcoming',
        source: 'reminder',
        isRead: false,
        urgent: remindDaysBefore <= 7 || (daysToClose !== null && daysToClose <= 14),
      });
    }

    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUserId,
          schemeId: scheme.id,
          remindDaysBefore,
          note,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        setDeadlineReminders((prev) => [saved, ...prev.filter((r) => r.schemeId !== scheme.id)]);
      }
      showToast('success', `Deadline reminder set (${remindDaysBefore}d before closing) & scheme saved.`);
    } catch {
      showToast('success', `Deadline reminder saved locally (${remindDaysBefore}d before closing).`);
    }
  };

  const removeDeadlineReminder = async (schemeId: string) => {
    setDeadlineReminders((prev) => prev.filter((r) => r.schemeId !== schemeId));
    setEventNotifications((prev) => prev.filter((n) => n.id !== `notif_rem_${schemeId}`));
    try {
      await fetch(`/api/reminders/${encodeURIComponent(schemeId)}?userId=${encodeURIComponent(activeUserId)}`, {
        method: 'DELETE',
      });
    } catch {}
    showToast('info', 'Deadline reminder removed.');
  };

  // --- Notifications ---
  const markNotificationRead = useCallback(
    (id: string) => {
      setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setEventNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setSupabaseNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));

      const sbItem = supabaseNotifications.find((n) => n.id === id);
      if (sbItem && !sbItem.isRead) {
        void markSupabaseNotificationRead(id).catch(() => {});
      }
    },
    [supabaseNotifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    const allIds = [
      ...notifications.map((n) => n.id),
      ...expiredNotifications.map((n) => n.id),
    ];
    setReadNotificationIds((prev) => Array.from(new Set([...prev, ...allIds])));
    setEventNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setSupabaseNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    const unreadSupabaseIds = supabaseNotifications
      .filter((n) => !n.isRead)
      .map((n) => n.id);
    if (unreadSupabaseIds.length > 0) {
      void markAllSupabaseNotificationsRead(unreadSupabaseIds).catch(() => {});
    }
  }, [notifications, expiredNotifications, supabaseNotifications]);

  // --- Live Deadline Verification (24h cached + on-demand) ---
  const DEADLINE_CHECK_STORAGE_KEY = 'schemeconnect_deadline_checks_v1';
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  const [refreshingDeadlineIds, setRefreshingDeadlineIds] = useState<string[]>([]);
  const [isRefreshingAllDeadlines, setIsRefreshingAllDeadlines] = useState(false);
  const [lastLiveDeadlineCheck, setLastLiveDeadlineCheck] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(DEADLINE_CHECK_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Record<string, string>;
      const values = Object.values(parsed).filter((v): v is string => typeof v === 'string');
      if (values.length === 0) return null;
      return values.sort().at(-1) || null;
    } catch {
      return null;
    }
  });
  const backgroundCheckTriggeredRef = useRef(false);
  const schemesRef = useRef<Scheme[]>(schemes);
  schemesRef.current = schemes;

  const readCheckTimestamps = useCallback((): Record<string, string> => {
    try {
      const raw = localStorage.getItem(DEADLINE_CHECK_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  }, []);

  const writeCheckTimestamps = useCallback((map: Record<string, string>) => {
    safeSetStorage(DEADLINE_CHECK_STORAGE_KEY, map);
  }, []);

  const runLiveDeadlineBatch = useCallback(
    async (targets: Scheme[], opts?: { silent?: boolean }) => {
      if (targets.length === 0) return 0;
      const ids = targets.map((s) => s.id);
      setRefreshingDeadlineIds((prev) => Array.from(new Set([...prev, ...ids])));

      try {
        const res = await fetch('/api/deadlines/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            schemes: targets.map((s) => ({
              id: s.id,
              name: s.name,
              state: s.state,
              officialUrl: s.officialUrl,
              currentClosingDate: s.applicationClosingDate,
            })),
          }),
        });

        const data = await res.json().catch(() => ({ updates: [], failedIds: ids, fallback: true }));
        const checkedAt = typeof data?.checkedAt === 'string' ? data.checkedAt : new Date().toISOString();
        const updates: Array<{
          id: string;
          closingDate?: string;
          sourceUrl?: string;
          deadlineNote?: string;
          verifiedDate?: string;
        }> = Array.isArray(data?.updates) ? data.updates : [];
        const failedIds: string[] = Array.isArray(data?.failedIds) ? data.failedIds : [];

        const map = readCheckTimestamps();
        for (const u of updates) {
          map[u.id] = checkedAt;
        }
        // Mark attempted fallback timestamps so background loader won't spam retries on quota errors
        for (const fid of failedIds) {
          if (opts?.silent) {
            map[fid] = checkedAt;
          }
        }
        writeCheckTimestamps(map);
        setLastLiveDeadlineCheck(checkedAt);

        if (updates.length > 0 || failedIds.length > 0) {
          const updateMap = new Map(updates.map((u) => [u.id, u]));
          const failedSet = new Set(failedIds);
          setSchemes((prev) =>
            prev.map((s) => {
              const u = updateMap.get(s.id);
              if (u) {
                return {
                  ...s,
                  applicationClosingDate:
                    u.closingDate && /^\d{4}-\d{2}-\d{2}$/.test(u.closingDate)
                      ? u.closingDate
                      : s.applicationClosingDate,
                  lastVerifiedDate: u.verifiedDate || checkedAt.slice(0, 10),
                  deadlineSourceUrl: u.sourceUrl || s.deadlineSourceUrl,
                  deadlineNote: u.deadlineNote || s.deadlineNote,
                  deadlineVerifyFallback: false,
                };
              }
              if (failedSet.has(s.id)) {
                return { ...s, deadlineVerifyFallback: true };
              }
              return s;
            })
          );
        }

        if (!opts?.silent) {
          if (updates.length > 0) {
            showToast('success', `Updated live deadline info for ${updates.length} scheme${updates.length > 1 ? 's' : ''}.`);
          } else {
            showToast('info', data?.error || 'Could not reach live sources — please verify on the official portal.');
          }
        }
        return updates.length;
      } catch {
        setSchemes((prev) =>
          prev.map((s) => (ids.includes(s.id) ? { ...s, deadlineVerifyFallback: true } : s))
        );
        if (!opts?.silent) {
          showToast('info', 'Live check unavailable — showing latest cached dates.');
        }
        return 0;
      } finally {
        setRefreshingDeadlineIds((prev) => prev.filter((id) => !ids.includes(id)));
      }
    },
    [readCheckTimestamps, writeCheckTimestamps, showToast]
  );

  const refreshSchemeDeadline = useCallback(
    async (schemeId: string) => {
      const target = schemesRef.current.find((s) => s.id === schemeId);
      if (!target) return;
      await runLiveDeadlineBatch([target], { silent: false });
    },
    [runLiveDeadlineBatch]
  );

  const refreshAllLiveDeadlines = useCallback(
    async (force = true) => {
      if (isRefreshingAllDeadlines) return;
      setIsRefreshingAllDeadlines(true);
      try {
        const timestamps = readCheckTimestamps();
        const now = Date.now();
        const published = schemesRef.current.filter((s) => s.status === 'published');
        const candidates = force
          ? published
          : published.filter((s) => {
              const last = timestamps[s.id];
              return !last || now - new Date(last).getTime() > TWENTY_FOUR_HOURS_MS;
            });

        // Prioritize flagship scholarships & closing schemes first (max 5 per live batch)
        const priorityIds = new Set(['sch-karnataka-ssp', 'sch-post-matric-sc', 'sch-csss-merit', 'sch-pm-kisan', 'sch-pmfby']);
        const prioritized = [...candidates].sort((a, b) => {
          const pa = priorityIds.has(a.id) ? 0 : 1;
          const pb = priorityIds.has(b.id) ? 0 : 1;
          if (pa !== pb) return pa - pb;
          return a.applicationClosingDate.localeCompare(b.applicationClosingDate);
        });

        await runLiveDeadlineBatch(prioritized.slice(0, 5), { silent: !force });
      } finally {
        setIsRefreshingAllDeadlines(false);
      }
    },
    [isRefreshingAllDeadlines, readCheckTimestamps, runLiveDeadlineBatch]
  );

  // Silent non-blocking 24h background deadline check on app load
  useEffect(() => {
    if (backgroundCheckTriggeredRef.current) return;
    backgroundCheckTriggeredRef.current = true;
    const timer = window.setTimeout(() => {
      const timestamps = readCheckTimestamps();
      const now = Date.now();
      const stale = schemesRef.current.filter((s) => {
        if (s.status !== 'published') return false;
        const last = timestamps[s.id] || s.lastVerifiedDate;
        if (!last) return true;
        const parsedMs = new Date(last).getTime();
        return Number.isNaN(parsedMs) || now - parsedMs > TWENTY_FOUR_HOURS_MS;
      });
      if (stale.length === 0) return;
      const priorityIds = new Set(['sch-karnataka-ssp', 'sch-post-matric-sc', 'sch-csss-merit']);
      const batch = [...stale]
        .sort((a, b) => (priorityIds.has(a.id) ? 0 : 1) - (priorityIds.has(b.id) ? 0 : 1))
        .slice(0, 3);
      void runLiveDeadlineBatch(batch, { silent: true });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [readCheckTimestamps, runLiveDeadlineBatch]);

  const unreadNotificationsCount = reconciledNotifications.unreadCount;

  return (
    <SchemeContext.Provider
      value={{
        schemes,
        savedSchemes,
        applications,
        notifications,
        expiredNotifications,
        auditLogs,
        documentChecklists,
        deadlineReminders,
        compareIds,
        toasts,
        getSchemeById,
        addScheme,
        updateScheme,
        verifySchemeNow,
        deleteScheme,
        toggleSchemeStatus,
        incrementSchemeView,
        resetSchemesToDefault,
        isSchemeSaved,
        toggleSaveScheme,
        removeSavedScheme,
        applyOrTrackScheme,
        updateApplicationStage,
        getApplicationBySchemeId,
        getDocumentStatus,
        toggleDocumentStatus,
        getSchemeDocumentProgress,
        isSchemeInCompare,
        toggleCompareScheme,
        setCompareSchemes,
        clearCompare,
        getReminderBySchemeId,
        setDeadlineReminder,
        removeDeadlineReminder,
        refreshSchemeDeadline,
        refreshAllLiveDeadlines,
        refreshingDeadlineIds,
        isRefreshingAllDeadlines,
        lastLiveDeadlineCheck,
        markNotificationRead,
        markAllNotificationsRead,
        refreshNotifications,
        isRefreshingNotifications,
        unreadNotificationsCount,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </SchemeContext.Provider>
  );
};

export const useSchemes = () => {
  const context = useContext(SchemeContext);
  if (!context) {
    throw new Error('useSchemes must be used within a SchemeProvider');
  }
  return context;
};
