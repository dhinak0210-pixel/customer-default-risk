# 🏆 Data-Analytics Hackathon Platform — Complete Master Plan (v3)
### *Team-Leader Login • Exclusive Problem Statements • ML/DL "Senior Data Engineer" Agents*
**Tailored for:** **70 teams** | Data-analytics hackathon | Non-developer "vibe coding" | **$0 running cost**

---

## 1. Executive Summary (What You're Building)

A single website for a **data-analytics hackathon** where:

1. **Only the Team Leader logs in**, using **Team Name + Team Leader's Email** (members don't need their own accounts).
2. After login, the leader **selects one problem statement**.
3. **Problem statements are exclusive** — the moment a team picks one, it is locked and **no other team can select it**. (So if there are 70 teams, you need ≥70 problem statements, or you allow 1 team per statement.)
4. The **Team Dashboard** shows team details, the chosen problem, and live hackathon phase.
5. The leader **submits the project**: live demo link, GitHub repo, project title, description, and sample photos/charts.
6. A set of **AI agents that role-play senior data-analytics engineers at top MNCs** (Google, Amazon, Microsoft, Netflix-style) grade every project across dimensions.
7. A **Live Demo Functional Tester agent actually opens the submitted demo link, clicks through it, and verifies it delivers the features the problem statement requires** — producing a per-feature checklist report with screenshots.
8. The grading uses **ML/DL models trained on the hackathon's problem statements** to produce a **ranked leaderboard** and help the admin declare a winner.

**Admin Panel** — see all 70 teams, which problem each picked, kick off the AI review, view each team's "senior engineer" scorecard, override rankings, and publish results.

---

## 2. Core Building Decision (Read This First)

> **You are "vibe coding."** Use an **AI coding assistant** (Lovable, Bolt.new, Cursor, v0) to generate and manage the code. Your job: *describe features clearly, review, and deploy.*

**Zero-cost, beginner-friendly stack:**

| Layer | Tool | Why | Cost |
|---|---|---|---|
| Frontend + Backend | **Next.js** (React) | One language, huge AI support, free hosting | Free |
| Database | **Supabase (PostgreSQL)** | Visual DB + auth + storage, no SQL needed | Free tier |
| Auth (Team Leader only) | **Supabase Auth** | Simple email login per team leader | Free |
| Photo / File Storage | **Supabase Storage** | Store sample charts/photos (500 MB free) | Free tier |
| Hosting | **Vercel** | One-click deploy, perfect Next.js pairing | Free |
| **ML/DL judging brain** | **Gemini API free tier** | LLM reasoning + embeddings + vision | Free tier |
| **Classic ML** | **scikit-learn** (in-app) | TF-IDF, similarity, anomaly detection | Free |
| **DL model training** | **Google Colab (free GPU)** | Train models on the hackathon problem statements | Free |
| **GitHub analysis** | **GitHub API + free PAT** | Repo stats, no rate-limit bottleneck | Free |
| **Demo testing** | **Playwright** (headless browser) | Opens & interacts with live demo links for the Functional Tester agent | Free |

**Realistic $0 note:** Everything here runs on free tiers — no registration fee is collected, and there is **no payment gateway**. The only optional cost is a **custom domain** (~₹800–1,200/yr).

---

## 3. Auth & Team Model (Changed for Your Requirement)

### How login works
- **There is NO individual signup for team members.** Only the **Team Leader** gets an account.
- The leader registers the team with:
  - **Team Name** (unique, used as the identifier)
  - **Team Leader Email** (must be a valid email; receives the login)
  - **Team Leader Name** + phone, and optionally the member list & roles.
- **Login = Team Name + Team Leader Email** (plus a password/one-time code for security). The app looks up the team by name & leader email and logs that team in.

> Security note: never rely on email alone as the password. The flow is: enter **Team Name + Leader Email** on the login screen, then verify with a **password** or **email OTP**. This keeps it simple for leaders while still secure.

### Team / member roles (stored, not logged-in)
- The leader records teammates in the dashboard: **name + role** (e.g., "Data Engineer", "ML Engineer", "Analyst", "Team Lead").
- Only the leader can edit the team. This keeps the login surface tiny (70 accounts total, not hundreds).

---

## 4. Exclusive Problem Statements (Key Feature)

### The rule
- The platform holds a pool of **problem statements** for a **data-analytics hackathon** (examples: *"Predict churn for a telecom dataset," "Forecast demand for an e-commerce retailer," "Detect fraud in credit-card transactions," "Segment customers for a bank,"* etc.).
- When the team leader logs in and **selects** a problem, that problem's status flips to **"Taken"** and is **locked to that team**.
- No other team can see it as selectable, and any attempt to pick it is blocked ("This problem statement is already taken").
- **One team per problem statement.** So **you need at least 70 distinct problem statements** to give all 70 teams a unique one. (You can have a couple of backups too.)
- The leader **can switch problems before submission** only if the other statement is still free; after submission it's locked.

### Database handling
- `PROBLEM_STATEMENTS.status` = `open | taken`, and `PROBLEM_STATEMENTS.taken_by_team_id`.
- A **database unique constraint** on `taken_by_team_id` + a check in code prevent two teams from ever grabbing the same statement (handles the rare "two clicks at once" race condition).

---

## 5. The "Senior Data-Analytics Engineer" Agents (Judging Core)

> The judging isn't just an AI giving a number — each agent **adopts the persona of a senior data-analytics/data-science engineer at a top MNC** and evaluates the project the way that person would, then reports structured scores and written feedback.

### The agent "interview panel"
When the admin clicks **"Evaluate Team,"** a panel of agents reviews the submission. Each is given a **persona prompt** so it evaluates like an expert reviewer:

| Agent / Persona | Focus | Method |
|---|---|---|
| **Data Quality Reviewer** *(like a senior Data Engineer @ Google)* | Dataset handling, cleaning, feature engineering, missing-data treatment | Reads the repo + description; LLM reasoning |
| **ML Model Architect** *(like a Lead ML Engineer @ Amazon)* | Model choice, training approach, evaluation metrics (accuracy, F1, RMSE), overfitting | Reads the repo + description; LLM reasoning |
| **Business Impact Analyst** *(like a senior Data Analyst @ Netflix)* | Does the solution actually solve the business problem? Clear insights, actionability | LLM reasoning on description + solution match |
| **Code & Repo Reviewer** *(like a Staff Engineer @ Microsoft)* | Repo structure, README, commits, code quality, reproducibility | GitHub API + LLM |
| **Live Demo Functional Tester** *(like a QA/test engineer opening the product live)* | **Actually opens the demo link, tests it, and checks it delivers the features the problem statement requires** | Headless browser + HTTP check + Gemini Vision/LLM |
| **Demo & Presentation Reviewer** *(like an analytics lead giving a stakeholder demo)* | Are charts/photos clear, demo presentable? | Gemini Vision |

### 🧪 The "Live Demo Functional Tester" Agent (opens & tests the demo)

This is the agent that **doesn't just check the link "exists"** — it **opens the live demo, uses it, and verifies it against a checklist generated from the problem statement.**

**Step 1 — Build a "must-have" checklist from the problem statement.**
Using the LLM (Gemini), the agent reads the team's chosen problem statement and produces a concrete checklist of what a working solution must show. Example — for *"Predict customer churn for a telecom dataset"*, the checklist might be:
- ☐ Shows an uploaded/real dataset
- ☐ Displays key data insights / charts
- ☐ Lets you run a churn prediction (upload CSV or input fields)
- ☐ Shows the prediction result (churn / no-churn)
- ☐ Displays model metrics (accuracy, F1, ROC)
- ☐ Has a clean, usable interface

**Step 2 — Open the live demo link (headless browser).**
- The agent launches a **headless browser** (free, via Playwright/Puppeteer) and navigates to the submitted `demo_link`.
- Records whether it loads (HTTP 200), how fast, and **captures a screenshot** of what it sees.
- Catches failures: 404, timeout, blank page, "deploying", password-gated, dead domain.

**Step 3 — Test it like a real user.**
- The agent **clicks and interacts**: fills inputs, clicks buttons, navigates pages, tries to upload a sample file — mimicking how a user/judge would use it.
- For each interaction it records whether it worked or errored.

**Step 4 — Check the checklist (features present?).**
- The agent sends the **screenshots + what it saw on screen + the checklist** to Gemini Vision/LLM and asks: *"Does this demo deliver each required feature? Mark present/absent/partial."*
- Result: a **per-feature pass/fail report** and a **Demo Functionality score 0–100**.

**Step 5 — Output.**
- `demo_loads` (yes/no), `load_time`, `screenshot(s)`, **`feature_checklist`** (each required feature = ✅/⚠️/❌), interaction results, and a **Demo Functionality score**.

> The screenshots and the feature-checklist report are stored in the scorecard, so the admin can **see exactly what the demo looked like** — making the demo test transparent and defensible.

### ML/DL trained on the problem statements
To make scoring **specific to your hackathon**, the pipeline is **trained/fine-tuned on the problem statements** you provide:

1. **Embeddings (ML):** Each problem statement and each project description is converted to a numeric vector (Gemini text-embedding). **Cosine similarity** tells the reviewer how well the team's solution actually addresses *its* specific problem statement. → **Problem–Solution Match score.**
2. **Classic ML (scikit-learn):** TF-IDF text features + a trained classifier grades description quality and technical depth.
3. **Optional DL (Google Colab free GPU):** Fine-tune a **small neural network / reranker** on your own problem statements + sample of good projects, so the "senior engineer" panel learns what a strong solution to *your* problems looks like. The app stays model-agnostic (reads a model file) so you can swap it in later.

### Final scoring dimensions (weights)

| Dimension | Agent / Method | Weight |
|---|---|---|
| **Problem–Solution Match** | Embeddings similarity vs chosen statement | 30% |
| **ML/Analysis Quality** | ML Architect + Data Quality agents | 25% |
| **Demo Works & Has Required Features** | **Live Demo Functional Tester** (opens, tests, checks problem-statement checklist) | 15% |
| **Business Impact / Insights** | Business Impact agent | 10% |
| **Code & Repo Quality** | GitHub + Code Reviewer agent | 10% |
| **Presentation / Photos** | Gemini Vision | 5% |
| **Description Quality** | Classic ML (TF-IDF classifier) | 5% |

**Total = 100% → Final Score (0–100) → Rank among 70 teams.**

> The **Live Demo Functional Tester** now carries **15%** of the score and produces the checklist report — the single most important proof that a submission actually *works*, not just that it was described.

### Each "senior engineer" outputs:
- A **score 0–100** for their dimension.
- **Written feedback** (a short review as if from that engineer).
- **Suggested improvements** the team could have made.

These combined = the **team's full scorecard**, shown in the admin panel.

### Anomaly / fairness flags (admin attention)
- ⚠️ Last-minute submission; repo created after deadline; 0–1 commits; **demo link doesn't load / 404 / times out**; **demo is missing one or more required features from the problem-statement checklist**; copy-pasted README; description that doesn't match repo content; statistical outliers across all 70 teams.

> A team that describes a great solution but whose **demo doesn't actually open** (or is missing required features) gets flagged and scores low on the Functional Tester — exactly what you want to catch.

---

## 6. Database Schema (Plain-Talk Version)

```
PROBLEM_STATEMENTS → id, title, description, category, dataset_link, prize,
                     status(open/taken), taken_by_team_id   ← exclusivity lives here
TEAMS              → id, team_name(unique), leader_email, leader_name, phone,
                     problem_statement_id, submission_status, final_score, rank
TEAM_MEMBERS       → id, team_id, member_name, role_in_team   ← stored, not logins
PROJECT_SUBMISSIONS→ id, team_id, title, description, demo_link, github_url, submitted_at
PROJECT_PHOTOS     → id, submission_id, photo_url, caption
ANALYSIS_RESULTS   → id, team_id, agent_scores_json, engineer_feedback_json,
                     demo_checklist_json, demo_screenshots[], demo_load_time,
                     anomaly_flags, final_score, rank, analyzed_at
```

> `demo_checklist_json` stores the required-features pass/fail report from the **Live Demo Functional Tester**, and `demo_screenshots` stores the screenshots it captured — so the admin can see the live demo exactly as the agent saw it.

---

## 7. Build Roadmap — Phase by Phase (Your "Vibe Coding" Recipe)

For each phase, copy the description as your prompt to the AI builder (Lovable / Bolt / Cursor / v0). Work in this order.

**Timeline: ~3 weeks part-time.**

| Phase | What to build | Duration |
|---|---|---|
| **0. Setup** | Accounts: Vercel, Supabase, GitHub (PAT), Google (Gemini key). Install AI builder. | 1 day |
| **1. Scaffold** | *"Create a Next.js app with Supabase, home page, auth, basic layout. Deploy to Vercel."* | 1–2 days |
| **2. Team-Leader Auth** | Register a team (team name + leader email + password), then login with team name + leader email. Only leaders log in. | 2 days |
| **3. Problem Statements (admin)** | Admin uploads 70+ data-analytics problem statements with category, dataset link. | 1–2 days |
| **4. Exclusive Selection** | Leader picks a problem → marked "taken" → locked to that team, hidden from others. | 2 days |
| **5. Team Dashboard** | Show team, members + roles, chosen problem, hackathon phase. | 1–2 days |
| **6. Project Submission** | Upload demo link, GitHub repo, title, description, multiple photos/charts (Supabase Storage). | 2 days |
| **7. Senior-Engineer Agents + ML/DL** | The judging pipeline (see §5 & the prompt below). | 5 days |
| **8. Leaderboard & Results** | Auto-ranked leaderboard, admin publish, leader sees team's rank. | 1–2 days |
| **9. Admin Analytics + Test** | Scorecards, anomaly review list, dry-run a fake team end-to-end. | 2 days |
| **10. Launch** | Invite 70 teams, go live. | 1 day |

### ⭐ Phase 8 — Senior-Engineer Judging build prompt
Feed this to your AI builder:

> *"Build an admin feature 'Evaluate Team.' Run these reviewer agents in sequence and store results in ANALYSIS_RESULTS.*
> 1. *Data Quality Reviewer (persona: senior Data Engineer at Google) — reads the repo & description, scores data handling/cleaning/feature engineering 0–100, writes feedback.*
> 2. *ML Model Architect (persona: Lead ML Engineer at Amazon) — scores model choice, training, evaluation metrics 0–100.*
> 3. *Business Impact Analyst (persona: senior Data Analyst at Netflix) — scores whether the solution solves the business problem and gives actionable insights 0–100.*
> 4. *Code & Repo Reviewer (persona: Staff Engineer at Microsoft) — uses the GitHub API (stored PAT) to score repo structure, README, commits, reproducibility 0–100.*
> 5. *Live Demo Functional Tester — using Playwright (headless browser): (a) generate a "must-have" feature checklist from the chosen problem statement via Gemini, (b) open the demo link, capture load status + screenshot, (c) click through/interact with the page, (d) send screenshots + checklist to Gemini Vision to mark each required feature ✅/⚠️/❌, and produce a Demo Functionality score 0–100 plus a feature-checklist report.*
> 6. *Demo & Presentation Reviewer — use Gemini vision on the photos/charts to score presentation 0–100.*
> 7. *SemanticAgent — compute Gemini embedding cosine-similarity between the project description and the chosen problem statement for the match score (0–100).*
> 8. *JudgeAgent — combine scores with weights 30/25/15/10/10/5/5 and apply anomaly flags (last-minute, empty repo, demo doesn't load, mismatch, missing required features) into a final score and rank.*
> *Show each team's full scorecard (scores + written engineer feedback + the demo feature-checklist report + screenshots) in the admin panel and sort teams into a leaderboard by final score."*

### ⭐ Optional DL upgrade (free, Google Colab)
Fine-tune a small neural ranking model on your problem statements + a sample of good submissions, then load it into the app as the judge's weighting brain. Until you have labeled data, the embedding + classic-ML + persona-agent blend fully covers ranking.

---

## 8. Key Implementation Notes (Trip-ups to avoid)

1. **You need ≥70 problem statements** — since each is exclusive and taken by exactly one team. Prepare 70–75 to have backups. Put them all in before opening selection.
2. **Enforce exclusivity with a DB constraint**, not just UI hiding — prevents two teams grabbing the same problem simultaneously.
3. **Repos must be public** — the GitHub reviewer can't read private repos. State in rules.
4. **Create a free GitHub PAT** — 70 repos hit the 60/hr unauthenticated rate limit; a PAT gives 5,000/hr.
5. **Keep a manual override** — AI is a strong assistant; you/judges adjust final ranks so results are defensible.
6. **Batch evaluations** to respect GitHub/Gemini rate limits instead of running all 70 at once.
7. **Back up the database** (Supabase backups) so submissions are never lost.
8. **Deploy on Vercel** — auto-rebuilds on push, so deploying is nearly invisible.
9. **Headless browser needs a runtime** — Playwright running inside a serverless Vercel function can be memory/timing-limited (each demo test can take 20–60s). If it times out, run the Functional Tester as a **Vercel background function** or a tiny **free cron/background worker** (e.g., a scheduled step that evaluates teams one at a time) instead of in the normal request path.
10. **Demos must be publicly reachable** — the tester can't open links behind a login wall, a "just for me" URL, or on a private localhost. Tell teams to deploy to a public host (Vercel/Netlify/Streamlit Cloud/Hugging Face Spaces) and share a public URL.

---

## 9. Zero-Cost Budget Summary

| Item | Cost |
|---|---|
| Vercel hosting (free plan) | ₹0 |
| Supabase DB + Auth + Storage (free tier) | ₹0 |
| Gemini API free tier (LLM + embeddings + vision) | ₹0 |
| Google Colab (free GPU, optional DL fine-tuning) | ₹0 |
| scikit-learn (in-app ML) | ₹0 |
| GitHub API + free PAT | ₹0 |
| **No payment gateway** | ₹0 (registration is free — no gateway needed) |
| Custom domain (optional) | ₹800–1,200/year |
| **Total to build & run** | **≈ ₹0 (plus optional domain)** |

---

## 10. Future / Optional Upgrades
- Email notifications when results publish.
- Public "Project Showcase" with each solution's charts.
- Telegram/WhatsApp bot for team updates.
- Auto certificate (PDF) generation.
- Scale later: upgrade Vercel/Supabase plans when events grow (only then cost rises).

---

## 11. Next Steps — Start Here
1. **Prepare your 70–75 problem statements** for the data-analytics hackathon (title, description, dataset link, prize).
2. **Create free accounts:** Vercel, Supabase, GitHub (PAT), Google Cloud (Gemini API key). *(No payment gateway needed — registration is free.)*
3. **Choose your AI builder:** Lovable / Bolt.new = most beginner-friendly; Cursor = best code quality. All free tiers.
4. **Run Phases 0 & 1**, then come back anytime for exact prompts, table design, or judging logic.

---

*v5 update: removed all payment/registration-fee features (no gateway, no PAYMENTS table, free registration). Existing: team-leader-only login, 70 teams, exclusive problem statements, senior-engineer personas, Live Demo Functional Tester agent, ML/DL trained on problem statements. Still fully vibe-codeable at ₹0.*
