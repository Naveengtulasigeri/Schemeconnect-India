/**
 * SchemeConnect India - Consent-Gated Form Auto-Suggestion & Autofill Store
 * Remembers previously entered non-sensitive eligibility inputs ONLY with explicit user consent
 * to display typing suggestions on future checks without auto-filling or auto-submitting forms.
 */

import { UserProfile } from '../types/index.ts';

export type AutofillFieldKey =
  | 'fullName'
  | 'age'
  | 'maritalStatus'
  | 'state'
  | 'district'
  | 'residenceArea'
  | 'category'
  | 'annualFamilyIncome'
  | 'educationLevel'
  | 'currentCourse'
  | 'institutionType'
  | 'previousExamPercentage'
  | 'yearOfStudy'
  | 'occupation'
  | 'landholdingAcres';

export type AutofillSuggestionsMap = Partial<Record<AutofillFieldKey, string[]>>;

const CONSENT_STORAGE_KEY = 'schemeconnect_autofill_consent';
const SUGGESTIONS_STORAGE_KEY = 'schemeconnect_field_suggestions';
const MAX_SUGGESTIONS_PER_FIELD = 6;
const MAX_VALUE_LENGTH = 100;

const ALLOWED_KEYS: AutofillFieldKey[] = [
  'fullName',
  'age',
  'maritalStatus',
  'state',
  'district',
  'residenceArea',
  'category',
  'annualFamilyIncome',
  'educationLevel',
  'currentCourse',
  'institutionType',
  'previousExamPercentage',
  'yearOfStudy',
  'occupation',
  'landholdingAcres',
];

function sanitizeSuggestionValue(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  const text = String(raw).trim();
  if (!text) return null;
  return text.slice(0, MAX_VALUE_LENGTH);
}

/**
 * Returns whether the user has explicitly consented to remembering entries for suggestions on this browser.
 */
export function getAutofillConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY) === 'granted';
  } catch {
    return false;
  }
}

/**
 * Updates user consent for browser auto-suggestions.
 * Revoking consent immediately erases all remembered suggestions from localStorage.
 */
export function setAutofillConsent(granted: boolean): void {
  try {
    if (granted) {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'granted');
    } else {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
      localStorage.removeItem(SUGGESTIONS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Reads previously remembered suggestions (only when consent is granted).
 */
export function getStoredSuggestions(): AutofillSuggestionsMap {
  if (!getAutofillConsent()) {
    return {};
  }
  try {
    const raw = localStorage.getItem(SUGGESTIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    const clean: AutofillSuggestionsMap = {};
    for (const key of ALLOWED_KEYS) {
      const list = parsed[key];
      if (Array.isArray(list)) {
        const sanitizedList = list
          .map((item) => sanitizeSuggestionValue(item))
          .filter((item): item is string => Boolean(item))
          .slice(0, MAX_SUGGESTIONS_PER_FIELD);
        if (sanitizedList.length > 0) {
          clean[key] = sanitizedList;
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

/**
 * Clears all remembered field suggestions from localStorage while keeping consent setting or resetting as needed.
 */
export function clearStoredSuggestions(): void {
  try {
    localStorage.removeItem(SUGGESTIONS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Checks whether any field has at least one remembered suggestion.
 */
export function hasAnyStoredSuggestions(map: AutofillSuggestionsMap): boolean {
  return ALLOWED_KEYS.some((key) => (map[key]?.length ?? 0) > 0);
}

function prependUnique(existing: string[] | undefined, value: string): string[] {
  const lower = value.toLowerCase();
  const deduped = (existing || []).filter((item) => item.toLowerCase() !== lower);
  return [value, ...deduped].slice(0, MAX_SUGGESTIONS_PER_FIELD);
}

/**
 * Records non-empty entered values into per-field suggestion history.
 * Strictly a no-op unless explicit user consent is granted.
 */
export function recordEligibilitySuggestions(
  profile: Partial<UserProfile>,
  consentOverride?: boolean
): AutofillSuggestionsMap {
  const allowed = consentOverride ?? getAutofillConsent();
  if (!allowed) {
    return {};
  }

  const current = getStoredSuggestions();
  const next: AutofillSuggestionsMap = { ...current };

  const entries: Array<[AutofillFieldKey, unknown]> = [
    ['fullName', profile.fullName],
    ['age', profile.age],
    ['maritalStatus', profile.maritalStatus],
    ['state', profile.state],
    ['district', profile.district],
    ['residenceArea', profile.residenceArea],
    ['category', profile.category],
    ['annualFamilyIncome', profile.annualFamilyIncome],
    ['educationLevel', profile.educationLevel],
    ['currentCourse', profile.currentCourse],
    ['institutionType', profile.institutionType],
    ['previousExamPercentage', profile.previousExamPercentage],
    ['yearOfStudy', profile.yearOfStudy],
    ['occupation', profile.occupation],
    ['landholdingAcres', profile.landholdingAcres],
  ];

  let changed = false;
  for (const [key, rawValue] of entries) {
    const cleanVal = sanitizeSuggestionValue(rawValue);
    if (!cleanVal) continue;
    next[key] = prependUnique(next[key], cleanVal);
    changed = true;
  }

  if (changed) {
    try {
      localStorage.setItem(SUGGESTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }

  return next;
}

/**
 * Filters a field's remembered suggestions dynamically based on the user's current input text.
 * Matches prefix first, then substring (case-insensitive), excluding exact already-entered matches.
 */
export function filterSuggestions(suggestions: string[] | undefined, query: string): string[] {
  if (!suggestions || suggestions.length === 0) return [];
  const q = query.trim().toLowerCase();
  if (!q) {
    return suggestions;
  }

  const prefixMatches: string[] = [];
  const substringMatches: string[] = [];

  for (const item of suggestions) {
    const lower = item.toLowerCase();
    if (lower === q) continue;
    if (lower.startsWith(q)) {
      prefixMatches.push(item);
    } else if (lower.includes(q)) {
      substringMatches.push(item);
    }
  }

  return [...prefixMatches, ...substringMatches];
}
