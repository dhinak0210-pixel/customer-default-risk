# 🚀 Production Deployment & Vercel Launch Guide

This guide walks you through deploying the **Data-Analytics Hackathon Platform** to production on **Vercel** with **Supabase** ($0 infrastructure cost).

---

## Step 1: Set Up Supabase Database (PostgreSQL)

1. Sign in to [Supabase](https://supabase.com) (Free Tier).
2. Create a new project named `data-analytics-hackathon`.
3. Open the **SQL Editor** in the left sidebar.
4. Open the `supabase_schema.sql` file from this project repository, copy its contents, paste them into the Supabase SQL Editor, and click **RUN**.
5. Go to **Project Settings -> API** and copy:
   - `Project URL`
   - `anon public key`

---

## Step 2: Configure Environment Variables

Create your production environment variables on Vercel (or in your local `.env.local` file):

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here

# Google Gemini AI API (Vision & Embeddings Multi-Agent Panel)
GEMINI_API_KEY=your-google-gemini-api-key-here

# GitHub PAT (Optional - Prevents GitHub API rate limits during repo inspection)
GITHUB_PAT=github_pat_your_token_here
```

---

## Step 3: Deploy to Vercel

### Option A: Vercel CLI (Recommended)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy project
vercel
```

### Option B: Deploy via GitHub
1. Push your code to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Data-Analytics Hackathon Platform"
   git branch -M main
   git remote add origin https://github.com/your-username/hackathon-platform.git
   git push -u origin main
   ```
2. Import the repository in [Vercel Dashboard](https://vercel.com/new).
3. Add the Environment Variables from Step 2.
4. Click **Deploy**.

---

## Step 4: Post-Deployment Verification Checklist

- [ ] **Home Page**: Verify 75 problem statements load and stats counter shows open/taken counts.
- [ ] **Team Leader Registration**: Test registering a team leader account.
- [ ] **Exclusive Problem Lock**: Test locking a problem statement and verify it flips to `status = 'taken'` across all users.
- [ ] **Submission Portal**: Test submitting a sample GitHub repo URL and Vercel/Streamlit live demo URL.
- [ ] **Admin AI Evaluation**: Log in to `/admin` and click **Batch Evaluate All Submitted Teams** to trigger Playwright and Gemini Senior Engineer personas.
- [ ] **Leaderboard & Showcase**: Verify top 3 podium rankings render with live demo proof links.

---

## 🎯 Architecture Summary

- **Framework**: Next.js 14 (App Router)
- **Database**: Supabase / PostgreSQL (with file-based JSON backup fallback)
- **AI Panel**: Google Gemini 1.5 Flash (Multi-Persona Senior Engineers)
- **Live Demo QA**: Playwright Headless Browser Inspector & HTTP Latency Check
- **Running Cost**: **$0** (Vercel Hobby + Supabase Free + Gemini API Free Tier)
