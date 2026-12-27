/**
 * SchemeConnect India - Supabase Data Mappers & Resilient Queries
 * Adapts database rows from Supabase tables (profiles, schemes, saved_schemes,
 * applications, eligibility_results) to existing frontend TypeScript models
 * without changing any UI components or layouts.
 */

import { supabase } from './supabase.ts';
import { INITIAL_SCHEMES } from '../data/schemes.ts';
import {
  ApplicationStage,
  BenefitType,
  EducationLevel,
  EligibilityAssessmentSummary,
  EligibilityRules,
  Gender,
  NotificationItem,
  NotificationStatus,
  OccupationType,
  SavedSchemeItem,
  Scheme,
  SchemeCategory,
  SchemeLevel,
  SocialCategory,
  User,
  UserApplication,
  UserProfile,
  UserRole,
} from '../types/index.ts';

type DbRow = Record<string, any>;

// Tracks tables that returned PGRST205 (missing) or 42501 (permission denied for current role)
// so background focus/refresh loops don't spam repeated 401/404 requests.
const unavailableTables = new Set<string>();

function isTableUnavailableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42501' ||
    String(error.message || '').toLowerCase().includes('permission denied')
  );
}

const INITIAL_BY_ID = new Map(INITIAL_SCHEMES.map((s) => [s.id, s]));
const INITIAL_BY_SLUG = new Map(INITIAL_SCHEMES.map((s) => [s.slug.toLowerCase(), s]));
const INITIAL_BY_NAME = new Map(INITIAL_SCHEMES.map((s) => [s.name.toLowerCase(), s]));

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(value)) {
    return value.map((v) => String(v)).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v)).filter(Boolean);
    } catch {
      return value
        .split(/\n|;|•/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return fallback;
}

function asObject<T extends Record<string, any>>(value: unknown, fallback: T): T {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as T;
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as T;
      }
    } catch {
      // ignore parse failure
    }
  }
  return fallback;
}

function normalizeRole(val: unknown): UserRole {
  const lower = String(val || 'citizen').toLowerCase();
  if (lower === 'admin') return 'admin';
  if (lower === 'superadmin') return 'superadmin';
  return 'citizen';
}

function normalizeSchemeLevel(val: unknown, fallback: SchemeLevel = 'Central'): SchemeLevel {
  const lower = String(val || '').toLowerCase();
  if (lower === 'state') return 'State';
  if (lower === 'private' || lower === 'csr') return 'Private';
  if (lower === 'central') return 'Central';
  return fallback;
}

function normalizeApplicationStage(val: unknown): ApplicationStage {
  const valid: ApplicationStage[] = [
    'Bookmarked',
    'Documents Prepared',
    'Applied Online',
    'Scrutiny / Verification',
    'Approved & Sanctioned',
    'Disbursed',
    'Rejected',
  ];
  const str = String(val || '').trim();
  const exact = valid.find((s) => s.toLowerCase() === str.toLowerCase());
  if (exact) return exact;

  const lower = str.toLowerCase();
  if (lower.includes('doc')) return 'Documents Prepared';
  if (lower.includes('applied') || lower.includes('submit')) return 'Applied Online';
  if (lower.includes('scrutiny') || lower.includes('verif') || lower.includes('review')) {
    return 'Scrutiny / Verification';
  }
  if (lower.includes('approv') || lower.includes('sanction')) return 'Approved & Sanctioned';
  if (lower.includes('disburs') || lower.includes('paid')) return 'Disbursed';
  if (lower.includes('reject')) return 'Rejected';
  return 'Bookmarked';
}

/**
 * Maps a row from Supabase `public.schemes` into the frontend `Scheme` shape,
 * enriching optional UI metadata from `INITIAL_SCHEMES` if a matching seed exists.
 */
export function mapDbRowToScheme(row: DbRow): Scheme {
  const id = String(row.id ?? row.scheme_id ?? `sch-${Date.now()}`);
  const rawName = String(row.name ?? row.title ?? row.scheme_name ?? 'Government Scheme');
  const rawSlug = String(
    row.slug ??
      rawName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
  );

  const seed =
    INITIAL_BY_ID.get(id) ||
    INITIAL_BY_SLUG.get(rawSlug.toLowerCase()) ||
    INITIAL_BY_NAME.get(rawName.toLowerCase());

  const rawRules = asObject<EligibilityRules>(
    row.eligibility_rules ?? row.eligibilityRules ?? row.rules,
    seed?.eligibilityRules || {}
  );

  // Merge flat eligibility columns if present on the schemes table
  const eligibilityRules: EligibilityRules = {
    ...rawRules,
    ...(row.min_age != null ? { minAge: Number(row.min_age) } : {}),
    ...(row.max_age != null ? { maxAge: Number(row.max_age) } : {}),
    ...(row.max_family_income != null || row.max_income != null
      ? { maxFamilyIncome: Number(row.max_family_income ?? row.max_income) }
      : {}),
    ...(row.allowed_categories ? { allowedCategories: asStringArray(row.allowed_categories) as SocialCategory[] } : {}),
    ...(row.education_levels ? { educationLevels: asStringArray(row.education_levels) as EducationLevel[] } : {}),
    ...(row.min_academic_percentage != null
      ? { minAcademicPercentage: Number(row.min_academic_percentage) }
      : {}),
  };

  const today = new Date().toISOString().split('T')[0];
  const nextYear = `${new Date().getFullYear() + 1}-03-31`;

  return {
    id,
    name: rawName,
    shortName: row.short_name ?? row.shortName ?? seed?.shortName,
    slug: rawSlug,
    category: (row.category ?? seed?.category ?? 'Education & Scholarships') as SchemeCategory,
    subCategory: row.sub_category ?? row.subCategory ?? seed?.subCategory,
    level: normalizeSchemeLevel(row.level ?? row.scheme_level, seed?.level ?? 'Central'),
    fundingType: row.funding_type ?? row.fundingType ?? seed?.fundingType ?? 'Government',
    organizationName: row.organization_name ?? row.organizationName ?? seed?.organizationName,
    state: row.state ?? seed?.state ?? 'All India',
    implementingMinistry:
      row.implementing_ministry ??
      row.implementingMinistry ??
      row.ministry ??
      row.department ??
      seed?.implementingMinistry ??
      'Government of India',
    targetBeneficiaries: asStringArray(
      row.target_beneficiaries ?? row.targetBeneficiaries,
      seed?.targetBeneficiaries ?? ['Indian Citizens']
    ),
    description: String(row.description ?? row.summary ?? seed?.description ?? ''),
    objective: String(row.objective ?? seed?.objective ?? row.description ?? ''),
    benefits: String(row.benefits ?? row.benefit_summary ?? seed?.benefits ?? ''),
    benefitType: (row.benefit_type ?? row.benefitType ?? seed?.benefitType ?? 'Direct Financial Assistance') as BenefitType,
    financialAssistanceAmount:
      row.financial_assistance_amount ??
      row.financial_assistance ??
      row.financialAssistanceAmount ??
      row.amount ??
      seed?.financialAssistanceAmount,
    eligibilityRules,
    requiredDocuments: asStringArray(
      row.required_documents ?? row.requiredDocuments ?? row.documents,
      seed?.requiredDocuments ?? ['Aadhaar Card', 'Income Certificate', 'Bank Account Passbook']
    ),
    applicationProcedure: asStringArray(
      row.application_procedure ?? row.applicationProcedure ?? row.steps,
      seed?.applicationProcedure ?? ['Visit the official government portal and submit the application form online.']
    ),
    officialUrl: String(
      row.official_url ?? row.officialUrl ?? row.apply_url ?? row.portal_url ?? seed?.officialUrl ?? 'https://www.india.gov.in'
    ),
    portalName: String(row.portal_name ?? row.portalName ?? seed?.portalName ?? 'Official Government Portal'),
    infoUrl: row.info_url ?? row.infoUrl ?? seed?.infoUrl,
    sourceOfInformation: String(
      row.source_of_information ?? row.sourceOfInformation ?? seed?.sourceOfInformation ?? 'Official Government Portal'
    ),
    lastVerifiedDate: String(row.last_verified_date ?? row.lastVerifiedDate ?? seed?.lastVerifiedDate ?? today).slice(0, 10),
    verificationStatus:
      (row.verification_status ?? row.verificationStatus ?? seed?.verificationStatus) === 'under_review'
        ? 'under_review'
        : 'verified',
    applicationStartDate: String(
      row.application_start_date ?? row.applicationStartDate ?? row.start_date ?? seed?.applicationStartDate ?? today
    ).slice(0, 10),
    applicationClosingDate: String(
      row.application_closing_date ??
        row.applicationClosingDate ??
        row.deadline ??
        row.end_date ??
        seed?.applicationClosingDate ??
        nextYear
    ).slice(0, 10),
    status: (['published', 'draft', 'archived'].includes(String(row.status || '').toLowerCase())
      ? String(row.status).toLowerCase()
      : seed?.status ?? 'published') as Scheme['status'],
    viewsCount: Number(row.views_count ?? row.viewsCount ?? seed?.viewsCount ?? 0),
    matchedCount: Number(row.matched_count ?? row.matchedCount ?? seed?.matchedCount ?? 0),
    farmerTags: row.farmer_tags ?? row.farmerTags ?? seed?.farmerTags,
    isNewlyAnnounced: row.is_newly_announced ?? row.isNewlyAnnounced ?? seed?.isNewlyAnnounced,
    announcedNote: row.announced_note ?? row.announcedNote ?? seed?.announcedNote,
    kannadaName: row.kannada_name ?? row.kannadaName ?? seed?.kannadaName,
    kannadaDepartment: row.kannada_department ?? row.kannadaDepartment ?? seed?.kannadaDepartment,
    kannadaBenefits: row.kannada_benefits ?? row.kannadaBenefits ?? seed?.kannadaBenefits,
    kannadaSummary: row.kannada_summary ?? row.kannadaSummary ?? seed?.kannadaSummary,
    applicableCrops: row.applicable_crops ?? row.applicableCrops ?? seed?.applicableCrops,
    eligibleFarmerCategories:
      row.eligible_farmer_categories ?? row.eligibleFarmerCategories ?? seed?.eligibleFarmerCategories,
  };
}

/**
 * Maps a Supabase Auth user + `public.profiles` row into the frontend `User` object.
 */
export function mapProfileRowToUser(
  authUser: { id: string; email?: string; created_at?: string; user_metadata?: Record<string, any> },
  profileRow?: DbRow | null
): User {
  const meta = authUser.user_metadata || {};
  const email = profileRow?.email || authUser.email || '';
  const fullName =
    profileRow?.full_name ||
    profileRow?.fullName ||
    profileRow?.name ||
    meta.full_name ||
    meta.fullName ||
    (email ? email.split('@')[0] : 'Citizen');
  const phone = profileRow?.phone || profileRow?.mobile || meta.phone || undefined;
  const state = profileRow?.state || meta.state || 'Karnataka';
  const role = normalizeRole(profileRow?.role ?? meta.role);

  const nestedProfile = asObject<Partial<UserProfile>>(
    profileRow?.profile_data ?? profileRow?.profile,
    {}
  );

  const profile: UserProfile = {
    fullName,
    email,
    phone,
    dateOfBirth: profileRow?.date_of_birth ?? nestedProfile.dateOfBirth,
    age: profileRow?.age != null ? Number(profileRow.age) : nestedProfile.age,
    gender: (profileRow?.gender ?? nestedProfile.gender ?? 'Male') as Gender,
    maritalStatus: profileRow?.marital_status ?? nestedProfile.maritalStatus,
    state,
    district: profileRow?.district ?? nestedProfile.district ?? 'Bengaluru Urban',
    residenceArea: (profileRow?.residence_area ?? nestedProfile.residenceArea ?? 'Urban') as 'Rural' | 'Urban',
    category: (profileRow?.category ?? profileRow?.social_category ?? nestedProfile.category ?? 'General') as SocialCategory,
    annualFamilyIncome: Number(
      profileRow?.annual_family_income ?? profileRow?.annual_income ?? nestedProfile.annualFamilyIncome ?? 250000
    ),
    bplCardHolder: Boolean(profileRow?.bpl_card_holder ?? nestedProfile.bplCardHolder ?? false),
    rationCardType: profileRow?.ration_card_type ?? nestedProfile.rationCardType,
    isMinority: Boolean(profileRow?.is_minority ?? nestedProfile.isMinority ?? false),
    isPersonWithDisability: Boolean(
      profileRow?.is_person_with_disability ?? profileRow?.is_pwd ?? nestedProfile.isPersonWithDisability ?? false
    ),
    disabilityPercentage:
      profileRow?.disability_percentage != null
        ? Number(profileRow.disability_percentage)
        : nestedProfile.disabilityPercentage,
    educationLevel: (profileRow?.education_level ??
      nestedProfile.educationLevel ??
      'Undergraduate (UG)') as EducationLevel,
    currentCourse: profileRow?.current_course ?? nestedProfile.currentCourse,
    institutionType: profileRow?.institution_type ?? nestedProfile.institutionType,
    institutionName: profileRow?.institution_name ?? nestedProfile.institutionName,
    previousExamPercentage:
      profileRow?.previous_exam_percentage != null
        ? Number(profileRow.previous_exam_percentage)
        : nestedProfile.previousExamPercentage,
    yearOfStudy: profileRow?.year_of_study ?? nestedProfile.yearOfStudy,
    occupation: (profileRow?.occupation ?? nestedProfile.occupation ?? 'Student') as OccupationType,
    employmentStatus: profileRow?.employment_status ?? nestedProfile.employmentStatus,
    isFarmer: Boolean(profileRow?.is_farmer ?? nestedProfile.isFarmer ?? false),
    landholdingAcres:
      profileRow?.landholding_acres != null
        ? Number(profileRow.landholding_acres)
        : nestedProfile.landholdingAcres,
    hasKisanCreditCard:
      profileRow?.has_kisan_credit_card ?? nestedProfile.hasKisanCreditCard,
    hasBankAccount: profileRow?.has_bank_account ?? nestedProfile.hasBankAccount ?? true,
    consentGiven: profileRow?.consent_given ?? nestedProfile.consentGiven ?? true,
    updatedAt: profileRow?.updated_at ?? nestedProfile.updatedAt ?? new Date().toISOString(),
  };

  return {
    id: authUser.id,
    email,
    fullName,
    phone,
    role,
    state,
    profile,
    createdAt: profileRow?.created_at || authUser.created_at || new Date().toISOString(),
  };
}

/**
 * Upserts a citizen's profile into `public.profiles` under RLS.
 * Tries the full column set first and automatically retries with core columns if the
 * table defines a smaller schema (PostgreSQL undefined-column / PGRST204 error).
 */
export async function upsertSupabaseProfile(
  userId: string,
  data: {
    fullName: string;
    email: string;
    phone?: string;
    role?: UserRole;
    state?: string;
    profile?: Partial<UserProfile>;
  }
): Promise<{ error: Error | null }> {
  const p = data.profile || {};
  const fullPayload: DbRow = {
    id: userId,
    full_name: data.fullName,
    email: data.email,
    phone: data.phone || null,
    role: data.role || 'citizen',
    state: p.state || data.state || 'Karnataka',
    district: p.district || null,
    gender: p.gender || null,
    age: p.age ?? null,
    category: p.category || null,
    annual_family_income: p.annualFamilyIncome ?? null,
    education_level: p.educationLevel || null,
    current_course: p.currentCourse || null,
    year_of_study: p.yearOfStudy || null,
    previous_exam_percentage: p.previousExamPercentage ?? null,
    occupation: p.occupation || null,
    is_farmer: p.isFarmer ?? false,
    bpl_card_holder: p.bplCardHolder ?? false,
    is_minority: p.isMinority ?? false,
    is_person_with_disability: p.isPersonWithDisability ?? false,
    updated_at: new Date().toISOString(),
  };

  const candidates: DbRow[] = [
    fullPayload,
    {
      id: userId,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone || null,
      state: p.state || data.state || 'Karnataka',
      role: data.role || 'citizen',
      updated_at: new Date().toISOString(),
    },
    {
      id: userId,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone || null,
      state: p.state || data.state || 'Karnataka',
    },
    {
      id: userId,
      full_name: data.fullName,
      email: data.email,
    },
  ];

  try {
    let lastErr: Error | null = null;
    for (const payload of candidates) {
      const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
      if (!error) return { error: null };
      lastErr = new Error(error.message);
      // Only retry smaller payload when PostgREST reports an unknown column
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) break;
    }

    return { error: lastErr };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not update profile.') };
  }
}

/**
 * Fetches schemes from Supabase `public.schemes`.
 * Returns `null` if the table is empty or unreadable (e.g. RLS denies anon reads) so callers can keep fallback data.
 */
export async function fetchSupabaseSchemes(forceRetry = false): Promise<Scheme[] | null> {
  if (!forceRetry && unavailableTables.has('schemes')) {
    return null;
  }
  try {
    const { data, error } = await supabase.from('schemes').select('*');
    if (error) {
      if (isTableUnavailableError(error)) {
        unavailableTables.add('schemes');
      }
      return null;
    }
    unavailableTables.delete('schemes');
    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }
    return data.map(mapDbRowToScheme);
  } catch {
    return null;
  }
}

/**
 * Fetches saved schemes for the authenticated user from `public.saved_schemes`.
 */
export async function fetchSupabaseSavedSchemes(
  userId: string,
  catalog: Scheme[]
): Promise<SavedSchemeItem[] | null> {
  try {
    const { data, error } = await supabase
      .from('saved_schemes')
      .select('*')
      .eq('user_id', userId);

    if (error || !Array.isArray(data)) {
      return null;
    }

    const catalogById = new Map(catalog.map((s) => [s.id, s]));
    const items: SavedSchemeItem[] = [];

    for (const row of data) {
      const schemeId = String(row.scheme_id ?? row.schemeId ?? '');
      const scheme = catalogById.get(schemeId) || INITIAL_BY_ID.get(schemeId);
      if (!scheme) continue;
      items.push({
        id: String(row.id ?? `saved_${schemeId}`),
        userId,
        schemeId,
        scheme,
        savedAt: String(row.saved_at ?? row.created_at ?? new Date().toISOString()),
        notes: typeof row.notes === 'string' ? row.notes : undefined,
      });
    }

    return items;
  } catch {
    return null;
  }
}

export async function insertSupabaseSavedScheme(
  userId: string,
  schemeId: string,
  notes?: string
): Promise<{ id?: string; error: Error | null }> {
  const candidates: DbRow[] = [
    { user_id: userId, scheme_id: schemeId, notes: notes || null },
    { user_id: userId, scheme_id: schemeId },
  ];

  try {
    let lastErr: Error | null = null;
    for (const payload of candidates) {
      const { data, error } = await supabase
        .from('saved_schemes')
        .insert(payload)
        .select('id')
        .maybeSingle();
      if (!error) return { id: data?.id ? String(data.id) : undefined, error: null };
      if (error.code === '23505') return { error: null }; // already saved
      lastErr = new Error(error.message);
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) break;
    }

    return { error: lastErr };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not save scheme.') };
  }
}

export async function deleteSupabaseSavedScheme(
  userId: string,
  schemeId: string
): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase
      .from('saved_schemes')
      .delete()
      .eq('user_id', userId)
      .eq('scheme_id', schemeId);
    return { error: error ? new Error(error.message) : null };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not remove saved scheme.') };
  }
}

/**
 * Fetches tracked applications for the authenticated user from `public.applications`.
 */
export async function fetchSupabaseApplications(
  userId: string,
  catalog: Scheme[]
): Promise<UserApplication[] | null> {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('user_id', userId);

    if (error || !Array.isArray(data)) {
      return null;
    }

    const catalogById = new Map(catalog.map((s) => [s.id, s]));
    const items: UserApplication[] = [];

    for (const row of data) {
      const schemeId = String(row.scheme_id ?? row.schemeId ?? '');
      const scheme = catalogById.get(schemeId) || INITIAL_BY_ID.get(schemeId);
      if (!scheme) continue;

      const stage = normalizeApplicationStage(row.stage ?? row.status);
      const appliedDate = String(row.applied_date ?? row.created_at ?? new Date().toISOString());
      const lastUpdatedDate = String(
        row.last_updated_date ?? row.updated_at ?? appliedDate
      );

      const rawTimeline = row.timeline ?? row.timeline_json;
      const timeline = Array.isArray(rawTimeline) && rawTimeline.length > 0
        ? rawTimeline.map((t: any) => ({
            stage: normalizeApplicationStage(t.stage ?? t.status),
            date: String(t.date ?? lastUpdatedDate),
            note: String(t.note ?? ''),
          }))
        : [
            {
              stage,
              date: lastUpdatedDate,
              note: String(row.remarks ?? row.notes ?? 'Tracked in SchemeConnect India.'),
            },
          ];

      items.push({
        id: String(row.id ?? `app_${schemeId}`),
        userId,
        schemeId,
        scheme,
        applicationNumber: row.application_number ?? row.applicationNumber ?? undefined,
        stage,
        appliedDate,
        lastUpdatedDate,
        remarks: typeof (row.remarks ?? row.notes) === 'string' ? String(row.remarks ?? row.notes) : undefined,
        timeline,
      });
    }

    return items;
  } catch {
    return null;
  }
}

export async function insertSupabaseApplication(
  userId: string,
  app: UserApplication
): Promise<{ id?: string; error: Error | null }> {
  const candidates: DbRow[] = [
    {
      user_id: userId,
      scheme_id: app.schemeId,
      stage: app.stage,
      status: app.stage,
      application_number: app.applicationNumber || null,
      applied_date: app.appliedDate || new Date().toISOString(),
      last_updated_date: app.lastUpdatedDate,
      remarks: app.remarks || null,
      timeline: app.timeline,
    },
    {
      user_id: userId,
      scheme_id: app.schemeId,
      stage: app.stage,
      remarks: app.remarks || null,
      applied_date: app.appliedDate || new Date().toISOString(),
    },
    {
      user_id: userId,
      scheme_id: app.schemeId,
      status: app.stage,
      notes: app.remarks || null,
    },
    {
      user_id: userId,
      scheme_id: app.schemeId,
      status: app.stage,
    },
    {
      user_id: userId,
      scheme_id: app.schemeId,
    },
  ];

  try {
    let lastErr: Error | null = null;
    for (const payload of candidates) {
      const { data, error } = await supabase
        .from('applications')
        .insert(payload)
        .select('id')
        .maybeSingle();
      if (!error) return { id: data?.id ? String(data.id) : undefined, error: null };
      lastErr = new Error(error.message);
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) break;
    }

    return { error: lastErr };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not save application.') };
  }
}

export async function updateSupabaseApplication(
  userId: string,
  applicationId: string,
  schemeId: string,
  stage: ApplicationStage,
  remarks?: string,
  timeline?: UserApplication['timeline']
): Promise<{ error: Error | null }> {
  const now = new Date().toISOString();
  const candidates: DbRow[] = [
    { stage, status: stage, remarks: remarks || null, last_updated_date: now, timeline },
    { stage, remarks: remarks || null, last_updated_date: now },
    { status: stage, notes: remarks || null, updated_at: now },
    { status: stage },
    { stage },
  ];

  try {
    let lastErr: Error | null = null;
    for (const payload of candidates) {
      const query = supabase.from('applications').update(payload).eq('user_id', userId);
      const { error } = applicationId.startsWith('app_')
        ? await query.eq('scheme_id', schemeId)
        : await query.eq('id', applicationId);

      if (!error) return { error: null };
      lastErr = new Error(error.message);
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) break;
    }

    return { error: lastErr };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not update application.') };
  }
}

/**
 * Persists an eligibility assessment summary to Supabase `eligibility_results`
 * when the table exists and RLS allows authenticated inserts.
 */
export async function saveSupabaseEligibilityResult(
  userId: string,
  summary: EligibilityAssessmentSummary
): Promise<{ error: Error | null }> {
  const compactResults = summary.results.map((r) => ({
    schemeId: r.scheme.id,
    schemeName: r.scheme.name,
    matchStatus: r.matchStatus,
    matchScore: r.matchScore,
    positiveReasons: r.positiveReasons,
    missingOrUnverifiedInfo: r.missingOrUnverifiedInfo,
    unmetCriteria: r.unmetCriteria,
  }));

  const candidates: DbRow[] = [
    {
      user_id: userId,
      profile_snapshot: summary.profileSnapshot,
      likely_eligible_count: summary.likelyEligibleCount,
      potentially_eligible_count: summary.potentiallyEligibleCount,
      not_eligible_count: summary.notEligibleCount,
      total_evaluated: summary.totalEvaluated,
      results: compactResults,
    },
    {
      user_id: userId,
      profile_data: summary.profileSnapshot,
      results: compactResults,
    },
  ];

  try {
    let lastErr: Error | null = null;
    for (const payload of candidates) {
      const { error } = await supabase.from('eligibility_results').insert(payload);
      if (!error) return { error: null };
      lastErr = new Error(error.message);
      if (error.code === 'PGRST205') break; // table not created yet
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) break;
    }

    return { error: lastErr };
  } catch (err) {
    return { error: err instanceof Error ? err : new Error('Could not save eligibility result.') };
  }
}

/**
 * Loads the latest eligibility profile snapshot saved in `eligibility_results` for a user.
 */
export async function fetchLatestSupabaseEligibilityProfile(
  userId: string
): Promise<Partial<UserProfile> | null> {
  try {
    const { data, error } = await supabase
      .from('eligibility_results')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    const snapshot = data.profile_snapshot ?? data.profile_data;
    if (snapshot && typeof snapshot === 'object') {
      return snapshot as Partial<UserProfile>;
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeNotificationType(val: unknown): NotificationItem['type'] {
  const lower = String(val || '').toLowerCase();
  if (lower.includes('deadline') || lower.includes('reminder') || lower.includes('closing')) {
    return 'deadline';
  }
  if (lower.includes('scheme') || lower.includes('scholarship') || lower.includes('announce')) {
    return 'new_scheme';
  }
  if (lower.includes('status') || lower.includes('application')) {
    return 'status_update';
  }
  return 'system';
}

function normalizeNotificationStatus(val: unknown): NotificationStatus | undefined {
  const lower = String(val || '').toLowerCase().trim();
  if (lower === 'closing_soon' || lower === 'closing soon') return 'closing_soon';
  if (lower === 'upcoming') return 'upcoming';
  if (lower === 'active' || lower === 'open' || lower === 'unread' || lower === 'new') return 'active';
  if (lower === 'expired' || lower === 'closed' || lower === 'passed') return 'expired';
  if (lower === 'archived' || lower === 'hidden') return 'archived';
  return undefined;
}

export function mapDbRowToNotification(row: DbRow): NotificationItem {
  const id = String(row.id ?? row.notification_id ?? `sb_notif_${Date.now()}`);
  const title = String(row.title ?? row.heading ?? row.subject ?? 'Notification');
  const message = String(row.message ?? row.body ?? row.content ?? row.description ?? '');
  const rawDate = row.created_at ?? row.date ?? row.published_at ?? row.updated_at ?? new Date().toISOString();
  const rawDeadline =
    row.deadline_date ??
    row.deadline ??
    row.expires_at ??
    row.application_closing_date ??
    undefined;

  return {
    id,
    userId: row.user_id ? String(row.user_id) : undefined,
    title,
    message,
    type: normalizeNotificationType(row.type ?? row.category),
    relatedSchemeId:
      row.related_scheme_id ?? row.scheme_id
        ? String(row.related_scheme_id ?? row.scheme_id)
        : undefined,
    date: String(rawDate),
    deadlineDate: rawDeadline ? String(rawDeadline).slice(0, 10) : undefined,
    status: normalizeNotificationStatus(row.status),
    source: 'supabase',
    isRead: Boolean(row.is_read ?? row.read ?? false),
    urgent: Boolean(row.urgent ?? row.is_urgent ?? false),
  };
}

/**
 * Fetches notifications from Supabase `public.notifications`, latest first.
 * Gracefully returns `null` if the table is not yet created (PGRST205) or restricted by RLS (42501).
 */
export async function fetchSupabaseNotifications(
  userId?: string,
  forceRetry = false
): Promise<NotificationItem[] | null> {
  if (!forceRetry && unavailableTables.has('notifications')) {
    return null;
  }
  try {
    // Attempt ordered query first (latest first)
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (userId) {
      query = query.or(`user_id.is.null,user_id.eq.${userId}`);
    }

    let { data, error } = await query;

    // Retry cleanly without user_id or created_at filter if column names differ
    if (
      error &&
      (error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column'))
    ) {
      const fallback = await supabase.from('notifications').select('*').limit(50);
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      if (isTableUnavailableError(error)) {
        unavailableTables.add('notifications');
      }
      return null;
    }

    unavailableTables.delete('notifications');
    if (!Array.isArray(data)) {
      return null;
    }

    return data
      .filter((row) => row && (row.title || row.message || row.body))
      .map(mapDbRowToNotification);
  } catch {
    return null;
  }
}

/**
 * Marks a single Supabase-sourced notification as read when RLS permits.
 */
export async function markSupabaseNotificationRead(notificationId: string): Promise<void> {
  if (unavailableTables.has('notifications')) return;
  const candidates: DbRow[] = [{ is_read: true }, { read: true }];
  try {
    for (const payload of candidates) {
      const { error } = await supabase
        .from('notifications')
        .update(payload)
        .eq('id', notificationId);
      if (!error) return;
      if (isTableUnavailableError(error)) {
        unavailableTables.add('notifications');
        return;
      }
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) return;
    }
  } catch {
    // Ignore transient network errors when syncing read state
  }
}

/**
 * Marks multiple Supabase-sourced notifications as read when RLS permits.
 */
export async function markAllSupabaseNotificationsRead(notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0 || unavailableTables.has('notifications')) return;
  const candidates: DbRow[] = [{ is_read: true }, { read: true }];
  try {
    for (const payload of candidates) {
      const { error } = await supabase
        .from('notifications')
        .update(payload)
        .in('id', notificationIds);
      if (!error) return;
      if (isTableUnavailableError(error)) {
        unavailableTables.add('notifications');
        return;
      }
      const isColumnError =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('column');
      if (!isColumnError) return;
    }
  } catch {
    // Ignore transient network errors when syncing bulk read state
  }
}

