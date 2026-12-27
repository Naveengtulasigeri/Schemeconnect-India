/**
 * SchemeConnect India - Type Definitions
 * Complete schema for users, profiles, schemes, eligibility rules, and matching engine
 */

export type UserRole = 'citizen' | 'admin' | 'superadmin';

export type Gender = 'Male' | 'Female' | 'Transgender' | 'Other' | 'All';

export type SocialCategory = 'General' | 'OBC' | 'SC' | 'ST' | 'EWS' | 'Minority';

export type EducationLevel =
  | 'Pre-Matric (Class 1-10)'
  | 'Higher Secondary (Class 11-12)'
  | 'Diploma / ITI'
  | 'Undergraduate (UG)'
  | 'Postgraduate (PG)'
  | 'Doctorate (Ph.D.) / Postdoc'
  | 'Non-Formal / Vocational'
  | 'None';

export type OccupationType =
  | 'Student'
  | 'Farmer'
  | 'Agricultural Labourer'
  | 'Unemployed Youth'
  | 'Self-Employed / Artisan'
  | 'Daily Wage Worker'
  | 'Salaried (Private)'
  | 'Salaried (Govt)'
  | 'Business Owner'
  | 'Homemaker'
  | 'Retired / Senior Citizen'
  | 'Other';

export type SchemeCategory =
  | 'Education & Scholarships'
  | 'Farmer Welfare & Agriculture'
  | 'Women & Child Welfare'
  | 'Social Security & Pensions'
  | 'Healthcare & Health Insurance'
  | 'Employment & Skill Development'
  | 'Housing & Rural Development'
  | 'Financial Inclusion & Business Loans'
  | 'Disability Empowerment';

export type SchemeLevel = 'Central' | 'State' | 'Private';

export type FundingType = 'Government' | 'Private / CSR Foundation';

export type BenefitType =
  | 'Direct Financial Assistance'
  | 'Scholarship / Fellowship'
  | 'Subsidized Loan / Credit'
  | 'Insurance Coverage'
  | 'Equipment / In-Kind Subsidy'
  | 'Skill Training & Stipend'
  | 'Pension';

export type SchemeStatus = 'published' | 'draft' | 'archived';

export interface EligibilityRules {
  minAge?: number;
  maxAge?: number;
  gender?: Gender[];
  states?: string[]; // Empty or contains 'All India' for central schemes
  districts?: string[];
  allowedCategories?: SocialCategory[];
  maxFamilyIncome?: number; // In INR per annum
  bplOnly?: boolean;
  disabilityRequired?: boolean;
  minDisabilityPercentage?: number;
  educationLevels?: EducationLevel[];
  minAcademicPercentage?: number;
  occupations?: OccupationType[];
  landholdingMaxAcres?: number; // 0 for landless, or max acreage
  residenceArea?: 'All' | 'Rural' | 'Urban';
  maritalStatus?: ('Single' | 'Married' | 'Widowed' | 'Divorced')[];
  minorityOnly?: boolean;
  customConditions?: {
    id: string;
    description: string;
    isMandatory: boolean;
  }[];
}

export interface Scheme {
  id: string;
  name: string;
  shortName?: string;
  slug: string;
  category: SchemeCategory;
  subCategory?: string;
  level: SchemeLevel;
  fundingType?: FundingType;
  organizationName?: string;
  state?: string; // e.g. "Central", "Karnataka", "Maharashtra", "All India"
  implementingMinistry: string;
  targetBeneficiaries: string[];
  description: string;
  objective: string;
  benefits: string;
  benefitType: BenefitType;
  financialAssistanceAmount?: string;
  eligibilityRules: EligibilityRules;
  requiredDocuments: string[];
  applicationProcedure: string[];
  officialUrl: string;
  portalName: string;
  infoUrl?: string;
  sourceOfInformation: string;
  lastVerifiedDate: string;
  verificationStatus: 'verified' | 'under_review';
  applicationStartDate: string;
  applicationClosingDate: string; // ISO or YYYY-MM-DD
  status: SchemeStatus;
  viewsCount?: number;
  matchedCount?: number;
  // Optional Farmer & Bilingual Metadata
  farmerTags?: FarmerBenefitTag[];
  isNewlyAnnounced?: boolean;
  announcedNote?: string;
  kannadaName?: string;
  kannadaDepartment?: string;
  kannadaBenefits?: string;
  kannadaSummary?: string;
  applicableCrops?: string[];
  eligibleFarmerCategories?: FarmerCategory[];
  // Optional department-wise deadlines & live verification metadata
  departmentDeadlines?: DepartmentDeadline[];
  deadlineNote?: string;
  deadlineSourceUrl?: string;
  deadlineVerifyFallback?: boolean;
}

export interface DepartmentDeadline {
  department: string;
  closingDate: string; // YYYY-MM-DD
  note?: string;
}

export type FarmerBenefitTag =
  | 'financial_assistance'
  | 'crop_insurance'
  | 'agricultural_loans'
  | 'irrigation'
  | 'seeds_fertilizers'
  | 'equipment_subsidies';

export type FarmerCategory = 'Marginal' | 'Small' | 'Other';

export interface FarmerEligibilityInput {
  farmerName: string;
  age: number;
  state: string;
  district: string;
  annualFamilyIncome: number;
  landholdingAcres: number;
  farmerCategory: FarmerCategory;
  cropType: string;
  casteCategory?: SocialCategory | '';
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  age?: number;
  gender: Gender;
  maritalStatus?: 'Single' | 'Married' | 'Widowed' | 'Divorced';
  state: string;
  district: string;
  residenceArea: 'Rural' | 'Urban';
  
  // Socio-Economic
  category: SocialCategory;
  annualFamilyIncome: number;
  bplCardHolder: boolean;
  rationCardType?: 'AAY (Antyodaya)' | 'BPL (Priority)' | 'APL (Non-Priority)' | 'None';
  isMinority: boolean;
  isPersonWithDisability: boolean;
  disabilityPercentage?: number;
  
  // Education
  educationLevel: EducationLevel;
  currentCourse?: string;
  institutionType?: 'Government' | 'Private Aided' | 'Private Unaided' | 'Autonomous';
  institutionName?: string;
  previousExamPercentage?: number;
  yearOfStudy?: string;
  
  // Occupation & Land
  occupation: OccupationType;
  employmentStatus?: 'Employed' | 'Unemployed' | 'Self-Employed' | 'Student';
  isFarmer: boolean;
  landholdingAcres?: number;
  hasKisanCreditCard?: boolean;
  hasBankAccount: boolean;
  
  // Consent
  consentGiven: boolean;
  updatedAt?: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  state?: string;
  profile?: UserProfile;
  createdAt: string;
}

export type MatchStatus = 'likely_eligible' | 'potentially_eligible' | 'not_eligible';

export interface RuleEvaluationResult {
  ruleName: string;
  description: string;
  userValue: string | number | boolean | undefined;
  requiredValue: string | number | boolean | string[] | undefined;
  isMandatory: boolean;
  status: 'passed' | 'failed' | 'needs_verification' | 'not_applicable';
  reason: string;
}

export interface EligibilityGapDetail {
  ruleName: string;
  severity: 'blocker' | 'missing_info';
  userValue: string;
  requiredValue: string;
  explanation: string;
  howToResolve: string;
}

export interface AlternativeSuggestion {
  schemeId: string;
  schemeName: string;
  shortName?: string;
  level: SchemeLevel;
  financialAssistanceAmount?: string;
  matchStatus: MatchStatus;
  matchScore: number;
  reason: string;
}

export interface SchemeMatchResult {
  scheme: Scheme;
  matchStatus: MatchStatus;
  matchScore: number; // 0 to 100 representing criteria fulfillment
  relevanceScore?: number; // Personalized ranking score incorporating state, course, year, category, income
  positiveReasons: string[];
  missingOrUnverifiedInfo: string[];
  unmetCriteria: string[];
  gapDetails?: EligibilityGapDetail[];
  suggestedAlternatives?: AlternativeSuggestion[];
  ruleEvaluations: RuleEvaluationResult[];
  requiredVerificationDocuments: string[];
}

export interface EligibilityAssessmentSummary {
  id: string;
  date: string;
  totalEvaluated: number;
  likelyEligibleCount: number;
  potentiallyEligibleCount: number;
  notEligibleCount: number;
  results: SchemeMatchResult[];
  profileSnapshot: Partial<UserProfile>;
}

export interface SavedSchemeItem {
  id: string;
  userId: string;
  schemeId: string;
  scheme: Scheme;
  savedAt: string;
  notes?: string;
}

export type ApplicationStage =
  | 'Bookmarked'
  | 'Documents Prepared'
  | 'Applied Online'
  | 'Scrutiny / Verification'
  | 'Approved & Sanctioned'
  | 'Disbursed'
  | 'Rejected';

export interface UserApplication {
  id: string;
  userId: string;
  schemeId: string;
  scheme: Scheme;
  applicationNumber?: string;
  stage: ApplicationStage;
  appliedDate?: string;
  lastUpdatedDate: string;
  remarks?: string;
  timeline: {
    stage: ApplicationStage;
    date: string;
    note: string;
  }[];
}

export type DocumentStatus = 'available' | 'missing';

export interface DocumentChecklistEntry {
  documentName: string;
  status: DocumentStatus;
  updatedAt: string;
}

// Map of schemeId -> Map of documentName -> DocumentStatus
export type DocumentChecklistStore = Record<string, Record<string, DocumentStatus>>;

export type DeadlineStatus = 'expired' | 'closing_soon' | 'open' | 'upcoming';

export interface DeadlineReminder {
  id: string;
  userId: string;
  schemeId: string;
  remindDaysBefore: number;
  createdAt: string;
  note?: string;
}

export type AssistantLanguage = 'en' | 'kn' | 'bilingual';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: AssistantLanguage;
  timestamp: string;
  isError?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export type NotificationStatus =
  | 'closing_soon'
  | 'upcoming'
  | 'active'
  | 'expired'
  | 'archived';

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'deadline' | 'new_scheme' | 'status_update' | 'system';
  relatedSchemeId?: string;
  date: string;
  deadlineDate?: string;
  status?: NotificationStatus;
  source?: 'supabase' | 'scheme' | 'application' | 'reminder';
  isRead: boolean;
  urgent?: boolean;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  adminEmail: string;
  action: 'SCHEME_CREATED' | 'SCHEME_UPDATED' | 'SCHEME_DELETED' | 'SCHEME_VERIFIED' | 'USER_UPDATED' | 'SETTINGS_CHANGED' | 'SYSTEM_SEED';
  details: string;
  targetId?: string;
}
