/**
 * SchemeConnect India - Express Full-Stack REST API & Vite Dev Server
 * Implements authentication, scheme catalog & verification management,
 * smart eligibility gap analyzer, persistent document checklists,
 * scholarship deadline reminders, and Kannada/English Gemini AI Assistant.
 */

import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { INITIAL_SCHEMES } from './src/data/schemes.ts';
import { runEligibilityAssessment, getGoogleDeadlineSearchUrl } from './src/utils/eligibilityEngine.ts';
import {
  Scheme,
  UserProfile,
  DocumentChecklistStore,
  DeadlineReminder,
  AssistantLanguage,
} from './src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

// --- FILE-BACKED PERSISTENCE STORE (Fixed safe server path) ---
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

interface PersistedData {
  schemes: Scheme[];
  users: any[];
  savedSchemes: any[];
  applications: any[];
  auditLogs: any[];
  // Map of userId -> schemeId -> documentName -> 'available' | 'missing'
  checklists: Record<string, DocumentChecklistStore>;
  reminders: DeadlineReminder[];
}

const DEFAULT_DATA: PersistedData = {
  schemes: [...INITIAL_SCHEMES],
  users: [
    {
      id: 'usr_student_rahul',
      email: 'student.rahul@example.com',
      fullName: 'Rahul Sharma',
      phone: '+91 98765 43210',
      role: 'citizen',
      state: 'Karnataka',
      createdAt: '2026-09-01T10:00:00Z',
    },
    {
      id: 'usr_admin_nodal',
      email: 'nodal.officer@schemeconnect.gov.in',
      fullName: 'Dr. Sunita Rao',
      phone: '+91 99000 88776',
      role: 'admin',
      state: 'Karnataka',
      createdAt: '2026-06-01T08:00:00Z',
    },
  ],
  savedSchemes: [],
  applications: [],
  auditLogs: [
    {
      id: 'log_init',
      timestamp: new Date().toISOString(),
      adminEmail: 'system@schemeconnect.gov.in',
      action: 'SYSTEM_SEED',
      details: 'Initialized certified Central, State & CSR schemes repository.',
    },
  ],
  checklists: {
    usr_student_rahul: {
      'sch-post-matric-sc': {
        'Previous Class / Degree Marksheet': 'available',
        'Bank Account passbook seeded with Aadhaar (DBT active)': 'available',
        'Caste / Community Certificate issued by competent Tahsildar / Revenue Authority': 'missing',
        'Income Certificate (Current financial year, issued by Revenue Officer)': 'missing',
      },
      'sch-karnataka-ssp': {
        'Karnataka Domicile / Study Certificate of minimum 7 years': 'available',
        'SSLC / PUC Registration Number': 'available',
        'Aadhaar Seeding Status with NPCI bank account': 'available',
        'RD Number of Caste and Income Certificate issued by Nadakacheri (Atalji Janasnehi Kendra)': 'missing',
      },
    },
  },
  reminders: [
    {
      id: 'rem_init_1',
      userId: 'usr_student_rahul',
      schemeId: 'sch-karnataka-ssp',
      remindDaysBefore: 7,
      createdAt: '2026-11-10T09:00:00Z',
      note: 'Complete college e-Attestation before 30 Nov closing date',
    },
  ],
};

function loadStore(): PersistedData {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      // Ensure any newly added INITIAL_SCHEMES are merged in
      const existingSchemes = Array.isArray(parsed.schemes) ? parsed.schemes : [...INITIAL_SCHEMES];
      const initialMap = new Map(INITIAL_SCHEMES.map((s) => [s.id, s]));
      const enrichedExisting = existingSchemes.map((s) => {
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
      const existingIds = new Set(enrichedExisting.map((s) => s.id));
      const mergedSchemes = [
        ...enrichedExisting,
        ...INITIAL_SCHEMES.filter((s) => !existingIds.has(s.id)),
      ];
      return {
        schemes: mergedSchemes,
        users: Array.isArray(parsed.users) ? parsed.users : DEFAULT_DATA.users,
        savedSchemes: Array.isArray(parsed.savedSchemes) ? parsed.savedSchemes : [],
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : DEFAULT_DATA.auditLogs,
        checklists: parsed.checklists && typeof parsed.checklists === 'object' ? parsed.checklists : DEFAULT_DATA.checklists,
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : DEFAULT_DATA.reminders,
      };
    }
  } catch (err) {
    console.warn('Could not read data/store.json, initializing fresh store:', err);
  }
  return structuredClone(DEFAULT_DATA);
}

let store: PersistedData = loadStore();

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist store.json:', err);
  }
}

// --- VALIDATION HELPERS ---
function isValidHttpUrl(urlStr: unknown): boolean {
  if (typeof urlStr !== 'string' || !urlStr.trim()) return false;
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeUserId(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s || !/^[a-zA-Z0-9_-]{2,64}$/.test(s)) {
    return 'guest';
  }
  return s;
}

function isAdminRequest(req: Request): boolean {
  const roleHeader = String(req.headers['x-user-role'] || '').toLowerCase();
  return roleHeader === 'admin' || roleHeader === 'superadmin';
}

// --- GEMINI AI CLIENT (Server-Side Only) ---
let cachedGeminiClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (cachedGeminiClient && cachedGeminiClient.apiKey === apiKey) {
    return cachedGeminiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedGeminiClient = { apiKey, client };
  return client;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getGeminiErrorStatus(err: unknown): number {
  const e = err as { status?: number; code?: number; error?: { code?: number } } | null;
  const raw = e?.status ?? e?.code ?? e?.error?.code;
  if (typeof raw === 'number' && raw >= 400 && raw < 600) return raw;
  return 500;
}

function isTransientGeminiError(err: unknown, status: number): boolean {
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String((err as { message?: string } | null)?.message || '').toLowerCase();
  return (
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

function shouldUseGoogleSearchForQuery(message: string): boolean {
  return /\b(latest|extended|extension|today|updated?\s+deadline|new\s+deadline|current\s+deadline|still\s+open|last\s+date\s+change|revised\s+date)\b/i.test(
    message
  );
}

function buildCompactSchemeContext(
  schemes: Scheme[],
  queryText: string,
  profileSummary: Record<string, unknown> | null
): { contextText: string; topSchemes: Scheme[] } {
  const published = schemes.filter((s) => s.status === 'published');
  const queryLower = queryText.toLowerCase();
  const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'what', 'when', 'how', 'can', 'are', 'you', 'give', 'tell', 'about', 'date', 'last', 'list', 'open', 'now', 'all', 'please', 'help', 'scheme', 'schemes']);
  const tokens = Array.from(
    new Set(
      queryLower
        .split(/[^a-z0-9\u0C80-\u0CFF]+/i)
        .filter((t) => t.length >= 2 && !stopWords.has(t))
    )
  );
  const profileState = typeof profileSummary?.state === 'string' ? profileSummary.state.toLowerCase() : '';
  const profileCategory = typeof profileSummary?.category === 'string' ? profileSummary.category.toLowerCase() : '';
  const profileOccupation = typeof profileSummary?.occupation === 'string' ? profileSummary.occupation.toLowerCase() : '';

  const scored = published.map((s) => {
    const haystack = [
      s.name,
      s.shortName || '',
      s.kannadaName || '',
      s.category,
      s.subCategory || '',
      s.state || '',
      s.portalName,
      s.implementingMinistry,
      ...(s.eligibilityRules.allowedCategories || []),
      ...(s.farmerTags || []),
      ...(s.applicableCrops || []),
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    if (queryLower.includes(s.name.toLowerCase())) score += 25;
    if (s.shortName && queryLower.includes(s.shortName.toLowerCase())) score += 18;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 4;
    }
    if (profileState && s.state?.toLowerCase() === profileState) score += 3;
    if (profileCategory && s.eligibilityRules.allowedCategories?.some((c) => c.toLowerCase() === profileCategory)) {
      score += 2;
    }
    if (profileOccupation === 'farmer' && s.category.toLowerCase().includes('agriculture')) {
      score += 4;
    }
    if (queryLower.includes('scholarship') && s.category === 'Education & Scholarships') score += 5;
    if (queryLower.includes('ssp') && s.id === 'sch-karnataka-ssp') score += 20;
    if (queryLower.includes('nsp') && s.officialUrl.includes('scholarships.gov.in')) score += 8;
    if (queryLower.includes('sc') && s.eligibilityRules.allowedCategories?.includes('SC')) score += 4;
    if (queryLower.includes('farmer') && s.category === 'Farmer Welfare & Agriculture') score += 6;
    if (s.applicationClosingDate >= new Date().toISOString().slice(0, 10)) score += 1;
    return { scheme: s, score };
  });

  const topSchemes = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.scheme);

  const contextText = topSchemes
    .map((s) => {
      const r = s.eligibilityRules;
      const deptLine =
        s.departmentDeadlines && s.departmentDeadlines.length > 0
          ? ` | Dept deadlines: ${s.departmentDeadlines.map((d) => `${d.department}: ${d.closingDate}`).join(', ')}`
          : '';
      return `- ${s.name} | Benefit: ${s.financialAssistanceAmount || s.benefits.slice(0, 90)} | Income limit: ${
        r.maxFamilyIncome ? `Rs.${r.maxFamilyIncome.toLocaleString('en-IN')}/yr` : 'None'
      } | Deadline: ${s.applicationClosingDate}${deptLine} | Official: ${s.officialUrl} | Search: ${getGoogleDeadlineSearchUrl(
        s.name
      )}`;
    })
    .join('\n');

  return { contextText, topSchemes };
}

function extractCitationsFromInteraction(interaction: any): Array<{ title: string; url: string }> {
  const seen = new Set<string>();
  const citations: Array<{ title: string; url: string }> = [];
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        const anns = Array.isArray(block?.annotations) ? block.annotations : [];
        for (const ann of anns) {
          if (ann?.type === 'url_citation' && typeof ann.url === 'string' && isValidHttpUrl(ann.url)) {
            if (!seen.has(ann.url)) {
              seen.add(ann.url);
              citations.push({
                title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : ann.url,
                url: ann.url,
              });
            }
          }
        }
      }
    }
  }
  return citations.slice(0, 6);
}

function extractJsonObject(text: string): any | null {
  if (!text) return null;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const startIdx = candidate.indexOf('{');
  const endIdx = candidate.lastIndexOf('}');
  if (startIdx === -1 || endIdx <= startIdx) return null;
  try {
    return JSON.parse(candidate.slice(startIdx, endIdx + 1));
  } catch {
    return null;
  }
}

// --- AUTHENTICATION MODULE ---
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { fullName, email, phone, role = 'citizen', state = 'Karnataka' } = req.body || {};
  if (typeof email !== 'string' || !email.trim() || typeof fullName !== 'string' || !fullName.trim()) {
    return res.status(400).json({ error: 'Full name and email are mandatory.' });
  }

  const existing = store.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'User already registered with this email.' });
  }

  const newUser = {
    id: `usr_${Date.now()}`,
    fullName: fullName.trim().slice(0, 120),
    email: email.trim().toLowerCase().slice(0, 160),
    phone: typeof phone === 'string' ? phone.trim().slice(0, 24) : '',
    role: role === 'admin' || role === 'superadmin' ? role : 'citizen',
    state: typeof state === 'string' ? state.trim().slice(0, 60) : 'Karnataka',
    createdAt: new Date().toISOString(),
  };
  store.users.push(newUser);
  saveStore();

  return res.status(201).json({
    message: 'Registration successful',
    token: `token_${newUser.id}`,
    user: newUser,
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email } = req.body || {};
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    const fallbackUser = {
      id: `usr_${Date.now()}`,
      fullName: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: 'citizen',
      createdAt: new Date().toISOString(),
    };
    store.users.push(fallbackUser);
    saveStore();
    return res.json({ token: `token_${fallbackUser.id}`, user: fallbackUser });
  }

  return res.json({
    message: 'Login successful',
    token: `token_${user.id}`,
    user,
  });
});

// --- SCHEMES CATALOG & VERIFICATION API ---
app.get('/api/schemes', (req: Request, res: Response) => {
  const { category, state, level, search } = req.query;
  let results = [...store.schemes];

  if (category && category !== 'All') {
    results = results.filter((s) => s.category.toLowerCase().includes(String(category).toLowerCase()));
  }
  if (state && state !== 'All India') {
    results = results.filter(
      (s) => s.level === 'Central' || s.state === state || s.eligibilityRules.states?.includes(String(state))
    );
  }
  if (level && level !== 'All') {
    results = results.filter((s) => s.level === level);
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.implementingMinistry.toLowerCase().includes(q)
    );
  }

  return res.json({ total: results.length, schemes: results });
});

app.get('/api/schemes/:id', (req: Request, res: Response) => {
  const scheme = store.schemes.find((s) => s.id === req.params.id);
  if (!scheme) {
    return res.status(404).json({ error: 'Scheme not found' });
  }
  scheme.viewsCount = (scheme.viewsCount || 0) + 1;
  saveStore();
  return res.json(scheme);
});

app.post('/api/schemes', (req: Request, res: Response) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Administrator privileges required to create schemes.' });
  }
  const body = req.body || {};
  if (typeof body.name !== 'string' || !body.name.trim()) {
    return res.status(400).json({ error: 'Scheme name is required.' });
  }
  if (!isValidHttpUrl(body.officialUrl)) {
    return res.status(400).json({ error: 'A valid http:// or https:// official application URL is required.' });
  }
  if (body.infoUrl && !isValidHttpUrl(body.infoUrl)) {
    return res.status(400).json({ error: 'Official info URL must start with http:// or https://.' });
  }

  const requestedId =
    typeof body.id === 'string' && /^sch-[a-zA-Z0-9_-]{3,64}$/.test(body.id.trim()) &&
    !store.schemes.some((s) => s.id === body.id.trim())
      ? body.id.trim()
      : `sch-${Date.now()}`;

  const newScheme: Scheme = {
    ...body,
    id: requestedId,
    name: body.name.trim().slice(0, 220),
    viewsCount: 0,
    matchedCount: 0,
    lastVerifiedDate: new Date().toISOString().split('T')[0],
    verificationStatus: body.verificationStatus === 'under_review' ? 'under_review' : 'verified',
    status: body.status || 'published',
  };
  store.schemes.unshift(newScheme);
  store.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    adminEmail: String(req.headers['x-user-email'] || 'admin@schemeconnect.gov.in'),
    action: 'SCHEME_CREATED',
    details: `Added new verified scheme: ${newScheme.name}`,
    targetId: newScheme.id,
  });
  saveStore();
  return res.status(201).json(newScheme);
});

app.put('/api/schemes/:id', (req: Request, res: Response) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Administrator privileges required to update schemes.' });
  }
  const index = store.schemes.findIndex((s) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Scheme not found' });
  }
  const body = req.body || {};
  if (body.officialUrl !== undefined && !isValidHttpUrl(body.officialUrl)) {
    return res.status(400).json({ error: 'Official URL must start with http:// or https://.' });
  }
  if (body.infoUrl !== undefined && body.infoUrl !== '' && !isValidHttpUrl(body.infoUrl)) {
    return res.status(400).json({ error: 'Info URL must start with http:// or https://.' });
  }

  store.schemes[index] = {
    ...store.schemes[index],
    ...body,
    id: store.schemes[index].id,
    lastVerifiedDate: body.lastVerifiedDate || new Date().toISOString().split('T')[0],
  };
  store.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    adminEmail: String(req.headers['x-user-email'] || 'admin@schemeconnect.gov.in'),
    action: 'SCHEME_UPDATED',
    details: `Updated details for scheme: ${store.schemes[index].name}`,
    targetId: store.schemes[index].id,
  });
  saveStore();
  return res.json(store.schemes[index]);
});

app.post('/api/schemes/:id/verify', (req: Request, res: Response) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Administrator privileges required to verify schemes.' });
  }
  const index = store.schemes.findIndex((s) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Scheme not found' });
  }
  const todayStr = new Date().toISOString().split('T')[0];
  store.schemes[index] = {
    ...store.schemes[index],
    verificationStatus: 'verified',
    lastVerifiedDate: todayStr,
  };
  store.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    adminEmail: String(req.headers['x-user-email'] || 'admin@schemeconnect.gov.in'),
    action: 'SCHEME_VERIFIED',
    details: `Verified official portal link & rules for "${store.schemes[index].name}" (${todayStr})`,
    targetId: store.schemes[index].id,
  });
  saveStore();
  return res.json(store.schemes[index]);
});

app.delete('/api/schemes/:id', (req: Request, res: Response) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Administrator privileges required to delete schemes.' });
  }
  const scheme = store.schemes.find((s) => s.id === req.params.id);
  if (!scheme) {
    return res.status(404).json({ error: 'Scheme not found' });
  }
  store.schemes = store.schemes.filter((s) => s.id !== req.params.id);
  store.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    adminEmail: String(req.headers['x-user-email'] || 'admin@schemeconnect.gov.in'),
    action: 'SCHEME_DELETED',
    details: `Deleted scheme: ${scheme.name}`,
    targetId: scheme.id,
  });
  saveStore();
  return res.json({ message: 'Scheme removed successfully', id: req.params.id, name: scheme.name });
});

app.post('/api/schemes/reset', (req: Request, res: Response) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Administrator privileges required to reset schemes.' });
  }
  store.schemes = structuredClone(INITIAL_SCHEMES);
  store.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    adminEmail: String(req.headers['x-user-email'] || 'admin@schemeconnect.gov.in'),
    action: 'SYSTEM_SEED',
    details: 'Reset scheme catalog to verified default Central & State schemes.',
  });
  saveStore();
  return res.json({ total: store.schemes.length, schemes: store.schemes });
});

// --- SMART ELIGIBILITY & GAP ANALYZER API ---
app.post('/api/eligibility/check', (req: Request, res: Response) => {
  const profile: Partial<UserProfile> = req.body;
  if (!profile || typeof profile !== 'object') {
    return res.status(400).json({ error: 'Profile payload is required.' });
  }
  if (profile.age !== undefined && (typeof profile.age !== 'number' || profile.age < 1 || profile.age > 115)) {
    return res.status(400).json({ error: 'Age must be between 1 and 115 years.' });
  }
  if (profile.annualFamilyIncome !== undefined && (typeof profile.annualFamilyIncome !== 'number' || profile.annualFamilyIncome < 0)) {
    return res.status(400).json({ error: 'Annual family income must be a non-negative number.' });
  }

  const assessment = runEligibilityAssessment(store.schemes, profile);
  return res.json(assessment);
});

// --- SMART DOCUMENT CHECKLIST API (Database-Persisted Progress) ---
app.get('/api/checklists', (req: Request, res: Response) => {
  const userId = sanitizeUserId(req.query.userId);
  const userChecklist = store.checklists[userId] || {};
  return res.json({ userId, checklists: userChecklist });
});

app.put('/api/checklists/:schemeId', (req: Request, res: Response) => {
  const { schemeId } = req.params;
  const scheme = store.schemes.find((s) => s.id === schemeId);
  if (!scheme) {
    return res.status(404).json({ error: 'Scheme not found.' });
  }

  const userId = sanitizeUserId(req.body?.userId);
  const documentName = typeof req.body?.documentName === 'string' ? req.body.documentName.trim() : '';
  const status = req.body?.status;

  if (!documentName || documentName.length > 300) {
    return res.status(400).json({ error: 'Valid documentName is required.' });
  }
  if (status !== 'available' && status !== 'missing') {
    return res.status(400).json({ error: 'Status must be either "available" or "missing".' });
  }

  if (!store.checklists[userId]) {
    store.checklists[userId] = {};
  }
  if (!store.checklists[userId][schemeId]) {
    store.checklists[userId][schemeId] = {};
  }

  store.checklists[userId][schemeId][documentName] = status;
  saveStore();

  const schemeMap = store.checklists[userId][schemeId];
  const totalDocs = scheme.requiredDocuments.length;
  const availableCount = scheme.requiredDocuments.filter((d) => schemeMap[d] === 'available').length;
  const progressPercent = totalDocs > 0 ? Math.round((availableCount / totalDocs) * 100) : 100;

  return res.json({
    schemeId,
    documentName,
    status,
    availableCount,
    totalDocs,
    progressPercent,
    documents: schemeMap,
  });
});

// --- SCHOLARSHIP DEADLINE REMINDERS API ---
app.get('/api/reminders', (req: Request, res: Response) => {
  const userId = sanitizeUserId(req.query.userId);
  const userReminders = store.reminders.filter((r) => r.userId === userId);
  return res.json({ userId, reminders: userReminders });
});

app.post('/api/reminders', (req: Request, res: Response) => {
  const userId = sanitizeUserId(req.body?.userId);
  const schemeId = typeof req.body?.schemeId === 'string' ? req.body.schemeId.trim() : '';
  const remindDaysBefore = Number(req.body?.remindDaysBefore ?? 7);
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : undefined;

  const scheme = store.schemes.find((s) => s.id === schemeId);
  if (!scheme) {
    return res.status(404).json({ error: 'Scheme not found.' });
  }
  if (!Number.isInteger(remindDaysBefore) || remindDaysBefore < 1 || remindDaysBefore > 60) {
    return res.status(400).json({ error: 'remindDaysBefore must be an integer between 1 and 60.' });
  }

  const existingIdx = store.reminders.findIndex((r) => r.userId === userId && r.schemeId === schemeId);
  const reminder: DeadlineReminder = {
    id: existingIdx >= 0 ? store.reminders[existingIdx].id : `rem_${Date.now()}`,
    userId,
    schemeId,
    remindDaysBefore,
    createdAt: new Date().toISOString(),
    note,
  };

  if (existingIdx >= 0) {
    store.reminders[existingIdx] = reminder;
  } else {
    store.reminders.unshift(reminder);
  }
  saveStore();

  return res.status(201).json(reminder);
});

app.delete('/api/reminders/:schemeId', (req: Request, res: Response) => {
  const userId = sanitizeUserId(req.query.userId);
  const { schemeId } = req.params;
  const beforeLen = store.reminders.length;
  store.reminders = store.reminders.filter((r) => !(r.userId === userId && r.schemeId === schemeId));
  if (store.reminders.length !== beforeLen) {
    saveStore();
  }
  return res.json({ message: 'Reminder removed', schemeId });
});

// --- LIVE DEADLINE REFRESH API (Gemini + Google Search Grounding) ---
app.post('/api/deadlines/refresh', async (req: Request, res: Response) => {
  const rawSchemes = Array.isArray(req.body?.schemes) ? req.body.schemes.slice(0, 5) : [];
  const schemeIds: string[] = rawSchemes
    .map((s: any) => (typeof s?.id === 'string' ? s.id : ''))
    .filter((id: string): id is string => Boolean(id));

  if (schemeIds.length === 0) {
    return res.status(400).json({ updates: [], failedIds: [], fallback: true, error: 'No schemes provided.' });
  }

  const checkedAt = new Date().toISOString();
  const todayIso = checkedAt.slice(0, 10);

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(200).json({
      updates: [],
      failedIds: schemeIds,
      checkedAt,
      fallback: true,
      error: 'Live deadline search unavailable right now. Please verify on the official portal.',
    });
  }

  const targets: Scheme[] = schemeIds
    .map((id: string) => store.schemes.find((s) => s.id === id))
    .filter((s: Scheme | undefined): s is Scheme => Boolean(s));

  if (targets.length === 0) {
    return res.json({ updates: [], failedIds: schemeIds, checkedAt, fallback: false });
  }

  const listPrompt = targets
    .map(
      (s: Scheme, i: number) =>
        `${i + 1}. id="${s.id}" | name="${s.name}" | state="${s.state || 'All India'}" | portal="${s.officialUrl}" | currentClosingDate="${s.applicationClosingDate}"`
    )
    .join('\n');

  const prompt = `Today is ${todayIso}. Use Google Search to check the latest official 2026-27 application closing date (deadline) for each Indian government scheme/scholarship below. Prefer official .gov.in notifications.
Schemes:
${listPrompt}

Return ONLY valid JSON (no prose outside JSON) in this exact schema:
{
  "updates": [
    {
      "id": "exact scheme id",
      "closingDate": "YYYY-MM-DD (keep currentClosingDate if no newer official date is confirmed)",
      "status": "open" | "closing_soon" | "closed_verify_extension",
      "sourceUrl": "verified official https:// URL",
      "deadlineNote": "short 1-line note if department-wise or extended, else empty string",
      "verifiedDate": "${todayIso}"
    }
  ]
}`;

  try {
    const TIMEOUT_SENTINEL = Symbol('deadline_timeout');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sdkPromise: Promise<any> = ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });
    // Prevent unhandled rejection if SDK settles after timeout
    sdkPromise.catch(() => undefined);

    const timeoutPromise = new Promise<typeof TIMEOUT_SENTINEL>((resolve) => {
      timer = setTimeout(() => resolve(TIMEOUT_SENTINEL), 12000);
    });

    const interaction = await Promise.race([sdkPromise, timeoutPromise]);
    if (timer) clearTimeout(timer);

    if (interaction === TIMEOUT_SENTINEL) {
      return res.status(200).json({
        updates: [],
        failedIds: schemeIds,
        checkedAt,
        fallback: true,
        error: 'Live deadline check is taking longer than expected — showing latest verified dates.',
      });
    }

    const rawText = typeof interaction?.output_text === 'string' ? interaction.output_text : '';
    const parsed = extractJsonObject(rawText);
    const citations = extractCitationsFromInteraction(interaction);
    const fallbackCitationUrl = citations[0]?.url;

    const rawUpdates = Array.isArray(parsed?.updates) ? parsed.updates : [];
    const appliedUpdates: Array<{
      id: string;
      closingDate: string;
      status: string;
      sourceUrl: string;
      deadlineNote?: string;
      verifiedDate: string;
    }> = [];
    const updatedSet = new Set<string>();

    for (const u of rawUpdates) {
      if (!u || typeof u.id !== 'string') continue;
      const target = store.schemes.find((s) => s.id === u.id);
      if (!target) continue;

      const dateValid = typeof u.closingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(u.closingDate.trim());
      const nextDate = dateValid ? u.closingDate.trim() : target.applicationClosingDate;
      const nextSource =
        typeof u.sourceUrl === 'string' && isValidHttpUrl(u.sourceUrl)
          ? u.sourceUrl
          : fallbackCitationUrl && isValidHttpUrl(fallbackCitationUrl)
          ? fallbackCitationUrl
          : target.officialUrl;
      const nextNote = typeof u.deadlineNote === 'string' && u.deadlineNote.trim() ? u.deadlineNote.trim().slice(0, 240) : target.deadlineNote;

      // Keep department-wise note intact for Karnataka SSP unless explicitly replaced with richer text
      const preserveDept = target.departmentDeadlines && target.departmentDeadlines.length > 0;
      const idx = store.schemes.findIndex((s) => s.id === u.id);
      if (idx !== -1) {
        store.schemes[idx] = {
          ...store.schemes[idx],
          applicationClosingDate: preserveDept && nextDate < store.schemes[idx].applicationClosingDate ? store.schemes[idx].applicationClosingDate : nextDate,
          lastVerifiedDate: todayIso,
          deadlineSourceUrl: nextSource,
          deadlineNote: nextNote,
          deadlineVerifyFallback: false,
        };
      }

      appliedUpdates.push({
        id: target.id,
        closingDate: store.schemes[idx].applicationClosingDate,
        status: typeof u.status === 'string' ? u.status : 'open',
        sourceUrl: nextSource,
        deadlineNote: store.schemes[idx].deadlineNote,
        verifiedDate: todayIso,
      });
      updatedSet.add(target.id);
    }

    if (appliedUpdates.length > 0) {
      saveStore();
    }

    const failedIds = schemeIds.filter((id: string) => !updatedSet.has(id));
    return res.json({
      updates: appliedUpdates,
      failedIds,
      citations,
      checkedAt,
      fallback: appliedUpdates.length === 0,
    });
  } catch (err: any) {
    const status = getGeminiErrorStatus(err);
    console.warn('Live deadline refresh fallback:', { status, message: String(err?.message || err) });
    return res.status(200).json({
      updates: [],
      failedIds: schemeIds,
      checkedAt,
      fallback: true,
      error: status === 429 ? 'Rate limit reached — showing latest cached dates.' : 'Live check unavailable — verify on official portal.',
    });
  }
});

// --- FAST STREAMING KANNADA & ENGLISH AI ASSISTANT API (Gemini 3.5 Flash-Lite) ---
app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const language: AssistantLanguage =
    req.body?.language === 'kn' || req.body?.language === 'bilingual' ? req.body.language : 'en';
  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];
  const profileSummary =
    req.body?.profileSummary && typeof req.body.profileSummary === 'object' ? req.body.profileSummary : null;
  const wantsStream = req.body?.stream !== false;

  if (!message) {
    return res.status(400).json({ error: 'Please enter a question to ask the assistant.' });
  }
  if (message.length > 1500) {
    return res.status(400).json({ error: 'Message is too long. Please keep questions under 1500 characters.' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'AI Assistant requires a configured GEMINI_API_KEY in server secrets.',
    });
  }

  const historySnippet = rawHistory
    .filter((h: any) => (h?.role === 'user' || h?.role === 'assistant') && typeof h?.content === 'string')
    .map((h: any) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content.trim().slice(0, 260)}`)
    .join('\n');

  const { contextText, topSchemes } = buildCompactSchemeContext(
    store.schemes,
    `${message} ${historySnippet}`,
    profileSummary
  );
  const usedSearch = shouldUseGoogleSearchForQuery(message);
  const todayIso = new Date().toISOString().slice(0, 10);

  const studentLine = profileSummary
    ? `Profile: State=${String(profileSummary.state || '?')}, Cat=${String(
        profileSummary.category || '?'
      )}, Income=Rs.${Number(profileSummary.annualFamilyIncome || 0).toLocaleString('en-IN')}, Edu=${String(
        profileSummary.educationLevel || '?'
      )}, Marks=${profileSummary.previousExamPercentage ?? '?'}%, Occ=${String(profileSummary.occupation || '?')}.`
    : 'Profile: Not filled yet.';

  const langRule =
    language === 'kn'
      ? 'Reply in simple natural Kannada (ಕನ್ನಡ). Keep official URLs clickable.'
      : language === 'bilingual'
      ? 'Reply briefly in English, then a short Kannada (ಕನ್ನಡ) summary.'
      : 'Reply in clear, simple English (match Kannada if user writes Kannada).';

  const systemInstruction = `You are VidyaSahayak for SchemeConnect India. Today: ${todayIso}.
${langRule}
Rules:
- Concise bullet points, under 110 words unless details are asked.
- Use ONLY the Top Matching Schemes below${usedSearch ? ' plus Google Search for live deadline updates' : ''}.
- Include clickable Markdown links [Portal](url) and [Check Latest Date](searchUrl) when relevant.
- Never guarantee approval; note final eligibility depends on official .gov.in verification. Never ask for Aadhaar/OTP/passwords.
${studentLine}
Top Matching Schemes:
${contextText}`;

  const promptInput = historySnippet ? `Recent chat:\n${historySnippet}\n\nQuestion: ${message}` : message;

  const fallbackSources = topSchemes.slice(0, 3).map((s) => ({
    title: s.shortName || s.name,
    url: s.officialUrl,
  }));

  if (wantsStream) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const runStreamOnce = async (withSearch: boolean) => {
      const requestBody: Record<string, unknown> = {
        model: 'gemini-3.5-flash-lite',
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      };
      if (withSearch) {
        requestBody.tools = [{ type: 'google_search' }];
      }

      const stream: any = await ai.interactions.create(requestBody as any);
      const citations: Array<{ title: string; url: string }> = [];
      const seenUrls = new Set<string>();
      let sentAnyText = false;

      for await (const event of stream) {
        if (clientClosed) break;
        if (event?.event_type === 'step.delta' && event?.delta?.type === 'text' && event.delta.text) {
          sentAnyText = true;
          sendEvent({ type: 'delta', text: event.delta.text });
        } else if (event?.event_type === 'step.complete' && Array.isArray(event?.step?.content)) {
          for (const block of event.step.content) {
            if (Array.isArray(block?.annotations)) {
              for (const ann of block.annotations) {
                if (ann?.type === 'url_citation' && isValidHttpUrl(ann.url) && !seenUrls.has(ann.url)) {
                  seenUrls.add(ann.url);
                  citations.push({ title: ann.title || ann.url, url: ann.url });
                }
              }
            }
          }
        }
      }
      return { sentAnyText, citations };
    };

    try {
      let result: { sentAnyText: boolean; citations: Array<{ title: string; url: string }> };
      let effectiveUsedSearch = usedSearch;

      try {
        result = await runStreamOnce(usedSearch);
      } catch (firstErr: any) {
        const firstStatus = getGeminiErrorStatus(firstErr);
        // If Google Search grounding hits quota/timeout, retry immediately with fast local catalog only
        if (usedSearch && !clientClosed && (firstStatus === 429 || firstStatus === 503 || firstStatus === 500)) {
          effectiveUsedSearch = false;
          result = await runStreamOnce(false);
        } else {
          throw firstErr;
        }
      }

      if (!result.sentAnyText && !clientClosed) {
        sendEvent({ type: 'error', error: 'No response generated. Please retry.' });
      } else if (!clientClosed) {
        sendEvent({
          type: 'done',
          usedSearch: effectiveUsedSearch,
          sources: result.citations.length > 0 ? result.citations.slice(0, 5) : fallbackSources,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      const status = getGeminiErrorStatus(err);
      console.error('Streaming AI Assistant error:', { status, message: String(err?.message || err) });
      sendEvent({
        type: 'error',
        error:
          status === 429
            ? 'Too many requests right now. Please wait a moment and retry.'
            : 'Could not reach the assistant. Please tap Retry.',
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
    return;
  }

  // Non-streaming JSON mode (e.g., direct REST test clients)
  try {
    const requestBody: Record<string, unknown> = {
      model: 'gemini-3.5-flash-lite',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    };
    if (usedSearch) {
      requestBody.tools = [{ type: 'google_search' }];
    }
    const interaction: any = await ai.interactions.create(requestBody as any);
    const replyText = String(interaction?.output_text || '').trim();
    if (!replyText) {
      return res.status(502).json({ error: 'Received an empty response. Please try again.' });
    }
    const citations = extractCitationsFromInteraction(interaction);
    return res.json({
      reply: replyText,
      usedSearch,
      sources: citations.length > 0 ? citations : fallbackSources,
      language,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    const status = getGeminiErrorStatus(err);
    console.error('AI Assistant error:', { status, message: String(err?.message || err) });
    return res.status(status).json({
      error: status === 429 ? 'Rate limit reached. Please retry shortly.' : 'Unable to reach AI Assistant right now.',
    });
  }
});

// --- SAVED SCHEMES ---
app.get('/api/saved-schemes', (_req: Request, res: Response) => {
  return res.json(store.savedSchemes);
});

app.post('/api/saved-schemes', (req: Request, res: Response) => {
  const { schemeId, notes } = req.body || {};
  const scheme = store.schemes.find((s) => s.id === schemeId);
  if (!scheme) return res.status(404).json({ error: 'Scheme not found' });

  const item = {
    id: `saved_${Date.now()}`,
    schemeId,
    scheme,
    savedAt: new Date().toISOString(),
    notes: typeof notes === 'string' ? notes.slice(0, 300) : undefined,
  };
  store.savedSchemes.push(item);
  saveStore();
  return res.status(201).json(item);
});

// --- APPLICATIONS ---
app.get('/api/applications', (_req: Request, res: Response) => {
  return res.json(store.applications);
});

app.post('/api/applications', (req: Request, res: Response) => {
  const { schemeId, stage = 'Applied Online', remarks } = req.body || {};
  const scheme = store.schemes.find((s) => s.id === schemeId);
  if (!scheme) return res.status(404).json({ error: 'Scheme not found' });

  const appItem = {
    id: `app_${Date.now()}`,
    schemeId,
    scheme,
    applicationNumber: `APP/${new Date().getFullYear()}/${Math.floor(100000 + Math.random() * 900000)}`,
    stage,
    appliedDate: new Date().toISOString(),
    lastUpdatedDate: new Date().toISOString(),
    remarks: remarks || 'Applied via official portal link',
    timeline: [
      {
        stage,
        date: new Date().toISOString(),
        note: remarks || 'Initial application tracked',
      },
    ],
  };
  store.applications.unshift(appItem);
  saveStore();
  return res.status(201).json(appItem);
});

// --- ADMIN REPORTS & AUDIT LOGS ---
app.get('/api/admin/dashboard', (_req: Request, res: Response) => {
  return res.json({
    totalSchemes: store.schemes.length,
    publishedCount: store.schemes.filter((s) => s.status === 'published').length,
    scholarshipsCount: store.schemes.filter((s) => s.category === 'Education & Scholarships').length,
    welfareCount: store.schemes.filter((s) => s.category !== 'Education & Scholarships').length,
    usersCount: store.users.length,
    applicationsCount: store.applications.length,
    remindersCount: store.reminders.length,
  });
});

app.get('/api/admin/audit-logs', (_req: Request, res: Response) => {
  return res.json(store.auditLogs);
});

// --- GLOBAL API ERROR HANDLER (Prevents HTML error pages on malformed JSON/API requests) ---
app.use((err: any, req: Request, res: Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api/')) {
    const status = typeof err?.status === 'number' ? err.status : 500;
    return res.status(status).json({
      error: status === 400 ? 'Invalid request payload.' : 'Internal server error.',
    });
  }
  return next(err);
});

// --- VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD) ---
const NO_WS_VITE_CLIENT_JS = `
const sheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (typeof url !== 'string' || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
export class ErrorOverlay {}
`.trim();

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Serve a WebSocket-free Vite client module in middleware mode so CSS injection works
    // without triggering failing HMR WebSocket connections or unhandled rejections.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(NO_WS_VITE_CLIENT_JS);
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SchemeConnect India server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer().catch((err) => {
    console.error('Failed to start SchemeConnect India server:', err);
    process.exit(1);
  });
}

export default app;
