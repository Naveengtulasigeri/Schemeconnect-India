# SchemeConnect India (AI-Powered Scholarship & Government Scheme Eligibility Checker)

**SchemeConnect India** is a centralized digital discovery and rule-based eligibility evaluation platform that connects Indian students, farmers, women, artisans, persons with disabilities, and senior citizens with verified Central and State government welfare schemes, scholarships, subsidies, and credit benefits.

----

## 🌟 Key Features

1. **Smart Deterministic Rule Matching Engine:**
   - Evaluates mandatory demographic, educational, economic, and occupational criteria.
   - Categorizes outcomes into:
     - **Likely Eligible** (all mandatory criteria satisfied)
     - **Potentially Eligible** (partial criteria or requires certificate verification)
     - **Not Eligible** (unmet mandatory conditions with explicit reasoning)
   - Transparent, human-readable match explanations ("Why you qualify", "Required verification certificates", and "Unmet conditions").

2. **Multi-Step Eligibility Questionnaire:**
   - Step 1: Personal Information (Age, gender, state of domicile, rural/urban classification).
   - Step 2: Socio-Economic Data (Social category: SC, ST, OBC, General, EWS; Annual family income ceiling slider; BPL card status; Disability % benchmark).
   - Step 3: Educational Qualifications (Class 1-10, Higher Secondary, Diploma/ITI, UG, PG, Ph.D.; Institution type; Previous exam marks %).
   - Step 4: Occupation & Livelihood (Student, Farmer, Artisan, Self-Employed, Daily Wage; Cultivable landholding in acres; Kisan Credit Card).
   - Step 5: Additional Specifics (Girl child in family, non-taxpaying family declaration).
   - Step 6: Review & Consent with zero credentials guarantee.
   - Quick one-click testing presets for Student, Farmer, Rural Woman, and Senior Citizen.

3. **Application Lifecycle Tracker:**
   - Monitor application milestones: *Bookmarked* ➔ *Documents Prepared* ➔ *Applied Online* ➔ *Scrutiny / Verification* ➔ *Approved & Sanctioned* ➔ *Disbursed*.
   - Add stage remarks, application registration numbers, and view historical timelines.

4. **Dedicated Categories & Directories:**
   - **Scholarships Hub:** NSP, Post-Matric SC/ST, Central Sector Merit Scholarships, AICTE Pragati for girls, State SSP.
   - **Government Schemes Hub:** PM-KISAN, PM Jan Arogya Yojana (Ayushman Bharat), PMMY Mudra Loans, PM-Awas Gramin.
   - **Welfare Hub:** PMMVY Maternity assistance, Sukanya Samriddhi Yojana, Senior Citizen Pensions (IGNOAPS), ADIP Divyangjan assistive devices.
   - **Browse All:** Advanced multi-dimensional filtering by jurisdiction (Central vs State), benefit type, and domicile state.

5. **Administrative Console:**
   - Role-based privileges: Citizen, Nodal Administrator, Chief Super Administrator.
   - Scheme CRUD: Add, edit, publish/draft, and delete schemes with dynamic eligibility rules configurator.
   - Real-time platform analytics (schemes count, category distribution, eligibility assessments).
   - Administrative audit log trail.
   - Export scheme catalog as CSV.

6. **Citizen Safety & Privacy First:**
   - No high-risk identifiers (Aadhaar number, bank credentials, biometrics) collected.
   - All external application actions route directly to verified `.gov.in` official portals.

---

## 🛠️ Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7, Lucide React, Canvas Confetti.
- **Backend:** Node.js, Express.js REST API architecture.
- **Database Architecture:** PostgreSQL with complete Prisma ORM schema (`prisma/schema.prisma`).
- **Hosting Ready:**
  - Frontend: Vercel / Netlify
  - Backend: Render / Railway
  - Database: Neon Serverless PostgreSQL / Supabase

---

## 🚀 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run Vite Frontend Development Server
npm run dev

# 3. Build for Production
npm run build

# 4. Start Full-Stack Express Server
npm run start
```

---

## 👥 Demo Personas for Instant Testing

Use the top-right profile dropdown in the navigation bar to quickly switch between roles and test profiles:
- **Student Persona:** Rahul Sharma (SC, UG B.Tech, Karnataka Domicile, Family Income: ₹1.8L)
- **Farmer Persona:** Rameshwar Patil (OBC, 3.5 acres land, Belagavi, Karnataka)
- **Rural Woman Persona:** Anita Devi (OBC, Married, Varanasi, Uttar Pradesh)
- **State Nodal Officer:** Dr. Sunita Rao (Administrator, Department of Social Welfare)
- **Chief Platform Administrator:** Rajesh Verma (Super Administrator)
