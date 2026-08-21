# 🏆 Data-Analytics Hackathon Platform

A production-ready, full-stack Data-Analytics Hackathon Platform designed to host **70 teams** with **75 exclusive problem statements**, Team Leader authentication, multi-agent AI judging by MNC Senior Engineer personas, and automated Playwright live demo inspection.

---

## 🌟 Key Features

- **75 Exclusive Problem Statements**: Data challenges across Telecom Churn, Fraud Detection, Supply Chain Forecasting, Healthcare Risk, and Recommendation Engines.
- **Atomic Single-Team Locking**: Each problem statement can be locked by **exactly 1 team** (`status = 'taken'`).
- **Team Leader Authentication**: Simplified login model (Team Name + Leader Email + Password). Teammates are recorded under the leader.
- **Multi-Agent Senior Engineer AI Panel**:
  - Google Sr. Data Engineer Persona (Data Quality & Cleaning)
  - Amazon Lead ML Engineer Persona (Model Choice & Hyperparameters)
  - Netflix Sr. Data Analyst Persona (Business Impact & ROI)
  - Microsoft Staff Engineer Persona (Code Cleanliness & GitHub README)
  - Playwright Live Demo QA Inspector (HTTP Latency, Feature Checklist, Screenshot Captures)
- **Admin Control Center**: Batch AI evaluations, scorecard inspector modal, and manual score overrides.
- **Public Showcase & Certificates**: Visual gallery of submitted solutions and auto-generated printable certificates.
- **CSV Data Export**: One-click download of all team evaluation results.

---

## 🚀 Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Run initial database seed (Seeds 75 problem statements)
npx tsx src/lib/seed.ts

# 3. Start local development server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 📖 Documentation & Guides

- **Deployment & Vercel Launch Guide**: [DEPLOYMENT.md](DEPLOYMENT.md)
- **Supabase PostgreSQL Schema**: [supabase_schema.sql](supabase_schema.sql)
- **Environment Variables Template**: [.env.example](.env.example)
- **Hackathon Master Plan**: [Hackathon_Platform_Master_Plan.md](Hackathon_Platform_Master_Plan.md)

---

## 🛠️ Stack & Running Cost

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + Custom Dark Theme & Glassmorphism Tokens
- **Database**: Supabase / PostgreSQL (with file-based JSON data persistence backup)
- **AI Engine**: Google Gemini 1.5 Flash (Vision & Text Embeddings)
- **Live Demo QA**: Playwright Headless Browser Inspector
- **Running Cost**: **$0** (Vercel Hobby + Supabase Free + Gemini API Free Tier)
