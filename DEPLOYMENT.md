# SchemeConnect India - Deployment & Production Architecture Guide

This guide details how to deploy **SchemeConnect India** using free or low-cost hosting platforms:
- **Database:** Neon Serverless PostgreSQL or Supabase
- **Backend API:** Render (Web Service) or Railway
- **Frontend App:** Vercel or Netlify

---

## 1. Database Setup (Neon PostgreSQL / Supabase)

### Step 1: Create a PostgreSQL Instance
1. Go to [Neon.tech](https://neon.tech) (Free tier includes 0.5 GB storage, autoscaling to zero) or [Supabase](https://supabase.com).
2. Create a new project named `schemeconnect-india-db`.
3. Copy the PostgreSQL connection URI, which looks like:
   ```
   postgresql://schemeuser:password123@ep-cool-butterfly-123456.ap-southeast-1.aws.neon.tech/schemeconnect?sslmode=require
   ```

### Step 2: Run Prisma Migrations
In your local or CI environment:
```bash
# Set connection string in .env
DATABASE_URL="postgresql://schemeuser:password123@ep-cool-butterfly-123456.ap-southeast-1.aws.neon.tech/schemeconnect?sslmode=require"

# Generate Prisma Client
npx prisma generate

# Push Schema to PostgreSQL
npx prisma db push

# Optional: Seed the database with official Central & State schemes
npm run db:seed
```

---

## 2. Backend Deployment (Render)

1. Sign up on [Render.com](https://render.com) and click **New + > Web Service**.
2. Connect your GitHub repository.
3. Configure the service:
   - **Environment:** `Node`
   - **Build Command:** `npm install && npx prisma generate`
   - **Start Command:** `node server.js` (or `npm run start`)
4. Add Environment Variables:
   - `DATABASE_URL`: Your Neon/Supabase PostgreSQL connection string
   - `JWT_SECRET`: A secure 64-character random string (e.g., `openssl rand -hex 32`)
   - `NODE_ENV`: `production`
   - `FRONTEND_URL`: `https://your-schemeconnect.vercel.app`
5. Click **Create Web Service**. Note your backend URL (e.g., `https://schemeconnect-api.onrender.com`).

---

## 3. Frontend Deployment (Vercel)

1. Sign up on [Vercel.com](https://vercel.com) and click **Add New > Project**.
2. Import the SchemeConnect repository.
3. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Configure Environment Variables:
   - `VITE_API_BASE_URL`: `https://schemeconnect-api.onrender.com/api`
5. Click **Deploy**.

---

## 4. Default Seed & Admin Credentials

When running demo seed scripts:
- **Super Administrator:** `admin@schemeconnect.gov.in` (Password: `Admin@India2026`)
- **Karnataka Admin:** `karnataka.nodal@schemeconnect.gov.in` (Password: `Admin@India2026`)
- **Sample Citizen (Student):** `student.rahul@example.com` (Password: `Citizen@123`)
- **Sample Farmer:** `farmer.ramesh@example.com` (Password: `Citizen@123`)

---

## 5. Security & Privacy Guarantees
- No Aadhaar or bank account numbers are collected during preliminary matching.
- HTTPS and strict CORS allowlists prevent cross-origin data exposure.
- JWT tokens with short expiry and bcrypt password hashing (cost factor 10).
