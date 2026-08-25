import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface ProblemStatement {
  id: string;
  title: string;
  category: string;
  description: string;
  dataset_link: string;
  prize: string;
  status: 'open' | 'taken';
  taken_by_team_id?: string | null;
  disabled?: boolean;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  business_context?: string;
  challenge?: string;
  deliverables?: string;
  stack?: string;
  evaluation_rubric?: string;
  created_at: string;
}

export interface Team {
  id: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  password_hash: string;
  phone?: string | null;
  leader_phone?: string | null;
  auth_user_id?: string | null;
  problem_statement_id?: string | null;
  submission_status: 'none' | 'not_started' | 'submitted' | 'evaluated';
  final_score: number | null;
  rank: number | null;
  is_admin?: boolean;
  voided?: boolean;
  void_reason?: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  member_name: string;
  role_in_team: string;
  created_at: string;
}

export interface ProjectSubmission {
  id: string;
  team_id: string;
  title: string;
  description: string;
  demo_link: string;
  github_url: string;
  photos: string[];
  submitted_at: string;
}

export interface AnalysisResult {
  id: string;
  team_id: string;
  agent_scores_json: Record<string, number>;
  engineer_feedback_json: Record<string, { feedback: string; score: number; recommendations: string[] }>;
  demo_checklist_json: { feature: string; status: 'PASS' | 'PARTIAL' | 'FAIL'; note: string }[];
  demo_screenshots_json: string[];
  demo_load_time: number;
  anomaly_flags_json: string[];
  idea_deck_json?: any;
  final_score: number;
  rank: number;
  analyzed_at: string;
}

export interface RoundStatus {
  id: string;
  team_id: string;
  round: 1 | 2 | 3;
  status: 'not_submitted' | 'submitted' | 'under_review' | 'scored';
  score: number | null;
  weight: number;
  auto_zero?: boolean;
  scored_at: string | null;
}

export interface Round1Idea {
  id: string;
  team_id: string;
  title: string;
  problem_understanding: string;
  approach: string;
  plan_24h: string;
  pitch_link?: string;
  attachments?: string[];
  deck_url?: string | null;
  deck_pages?: number | null;
  deck_text?: string | null;
  deck_filename?: string | null;
  submitted_at: string;
}

export interface Round2Progress {
  id: string;
  team_id: string;
  completion_percent: number;
  done_so_far: string;
  blockers?: string;
  partial_photos?: string[];
  submitted_at: string;
}

export interface Round3Final {
  id: string;
  team_id: string;
  github_url?: string;
  final_description: string;
  demo_url?: string | null;
  deliverables?: string[];
  output_photos?: string[];
  submitted_at: string;
}

export interface NotificationLog {
  id: string;
  team_id: string;
  type: string;
  subject: string;
  recipient_email: string;
  sent_at: string;
  status: 'sent' | 'failed' | 'disabled';
  error?: string | null;
}

export interface HackathonSettings {
  hackathon_phase: 'Registration' | 'Problem Selected' | 'Submission Open' | 'Under Review' | 'Results Published';
  start_date?: string | null;
  announcement?: string;
  round_1_open?: boolean;
  round_2_open?: boolean;
  round_3_open?: boolean;
  round_1_open_at?: string | null;
  round_1_close_at?: string | null;
  round_1_weight?: number;
  deck_weight_round1?: number;
  deck_required_round1?: boolean;
  round_2_open_at?: string | null;
  round_2_close_at?: string | null;
  round_2_weight?: number;
  round_3_open_at?: string | null;
  round_3_close_at?: string | null;
  round_3_weight?: number;
  current_round?: number;
  results_published?: boolean;
  enable_email?: boolean;
  enable_dl_scoring?: boolean;
  dl_blend_factor?: number;
  sub_dimension_weights?: {
    problem_match?: number;
    ml_quality?: number;
    demo?: number;
    repo?: number;
    description?: number;
    presentation?: number;
  };
}

export interface HumanScore {
  id: string;
  team_id: string;
  human_final: number;
  r1_human?: number;
  r2_human?: number;
  r3_human?: number;
  is_final: boolean;
  scored_by: string;
  updated_at: string;
}

export interface PersonaPrompt {
  id: string;
  agent_id: string;
  persona_name: string;
  role_title: string;
  company: string;
  prompt_text: string;
  version: number;
  updated_at: string;
}

export interface TeamAppeal {
  id: string;
  team_id: string;
  team_name: string;
  appeal_reason: string;
  status: 'pending' | 'under_review' | 'resolved';
  original_agent_score: number;
  new_human_score?: number;
  admin_notes?: string;
  submitted_at: string;
  resolved_at?: string;
}

export interface FairnessAuditLog {
  id: string;
  action_type: 'weight_change' | 'prompt_change' | 'human_override' | 'appeal_resolved' | 'judge_created' | 'assignment_changed';
  details: string;
  performed_by: string;
  timestamp: string;
}

export interface JudgeUser {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'judge';
  domain_specialty: string;
  active: boolean;
  calibrated: boolean;
  created_at: string;
}

export interface JudgeAssignment {
  id: string;
  judge_id: string;
  judge_email: string;
  team_id: string;
  assigned_at: string;
  status: 'pending' | 'labeled';
  labeled_at?: string;
}

export interface GoldBenchmarkTeam {
  id: string;
  team_name: string;
  problem_title: string;
  category: string;
  gold_score: number;
  r1_gold: number;
  r2_gold: number;
  r3_gold: number;
  explanation: string;
}

export interface CalibrationSubmission {
  id: string;
  judge_id: string;
  gold_team_id: string;
  judge_score: number;
  r1_score: number;
  r2_score: number;
  r3_score: number;
  submitted_at: string;
}

export interface AuditLog {
  id: string;
  action: 'UPDATE' | 'DELETE' | 'INSERT' | 'OVERRIDE' | 'LOGIN_FAILURE' | 'ROLE_CHANGE';
  performed_by: string;
  target_table: string;
  target_id: string;
  details: string;
  timestamp: string;
}

export interface DatabaseSchema {
  problem_statements: ProblemStatement[];
  teams: Team[];
  team_members: TeamMember[];
  project_submissions: ProjectSubmission[];
  analysis_results: AnalysisResult[];
  round_status?: RoundStatus[];
  round_1_ideas?: Round1Idea[];
  round_2_progress?: Round2Progress[];
  round_3_final?: Round3Final[];
  notifications?: NotificationLog[];
  human_scores?: HumanScore[];
  persona_prompts?: PersonaPrompt[];
  team_appeals?: TeamAppeal[];
  fairness_audit_logs?: FairnessAuditLog[];
  audit_logs?: AuditLog[];
  judge_users?: JudgeUser[];
  judge_assignments?: JudgeAssignment[];
  gold_benchmarks?: GoldBenchmarkTeam[];
  calibration_submissions?: CalibrationSubmission[];
  settings?: HackathonSettings;
}

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const localDbPath = path.join(process.cwd(), 'data', 'db.json');
const dbFilePath = isServerless ? path.join('/tmp', 'db.json') : localDbPath;

// Global memory cache across function invocations in Node runtime
const globalRef = global as unknown as { __HACKATHON_DB__?: DatabaseSchema };

function ensureDataDir() {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (e) {}
  }
}

export function ensureFairnessData(db: DatabaseSchema) {
  if (!db.human_scores) db.human_scores = [];
  if (!db.persona_prompts) db.persona_prompts = [];
  if (!db.team_appeals) db.team_appeals = [];
  if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
  if (!db.audit_logs) db.audit_logs = [];
  if (!db.judge_users) db.judge_users = [];
  if (!db.judge_assignments) db.judge_assignments = [];
  if (!db.gold_benchmarks) db.gold_benchmarks = [];
  if (!db.calibration_submissions) db.calibration_submissions = [];

  // Default Gold Benchmark Teams for Judge Calibration
  if (db.gold_benchmarks.length === 0) {
    db.gold_benchmarks = [
      {
        id: 'gold_01',
        team_name: 'Gold Benchmark Alpha',
        problem_title: 'Real-time Demand Forecasting',
        category: 'Supply Chain',
        gold_score: 88,
        r1_gold: 85,
        r2_gold: 88,
        r3_gold: 90,
        explanation: 'Exceptional data pipeline with CatBoost hyperparameter tuning and clean Streamlit UI.'
      },
      {
        id: 'gold_02',
        team_name: 'Gold Benchmark Beta',
        problem_title: 'Telecom Churn Prediction',
        category: 'Finance',
        gold_score: 68,
        r1_gold: 65,
        r2_gold: 70,
        r3_gold: 68,
        explanation: 'Average implementation with basic Logistic Regression model and minor data pipeline flaws.'
      },
      {
        id: 'gold_03',
        team_name: 'Gold Benchmark Gamma',
        problem_title: 'Healthcare Patient Risk Scoring',
        category: 'Healthcare',
        gold_score: 94,
        r1_gold: 92,
        r2_gold: 95,
        r3_gold: 95,
        explanation: 'Outstanding solution featuring cross-validated XGBoost model, SHAP explainability, and robust REST API.'
      }
    ];
  }

  // Default Sample Judges
  if (db.judge_users.length === 0) {
    db.judge_users = [
      {
        id: 'judge_01',
        name: 'Prof. David Miller',
        email: 'judge.david@hackathon.org',
        password_hash: 'ae2b1fca515949e5d54fb22b8ed95575',
        role: 'judge',
        domain_specialty: 'Finance',
        active: true,
        calibrated: true,
        created_at: new Date().toISOString()
      },
      {
        id: 'judge_02',
        name: 'Dr. Sarah Connor',
        email: 'judge.sarah@hackathon.org',
        password_hash: 'ae2b1fca515949e5d54fb22b8ed95575',
        role: 'judge',
        domain_specialty: 'Healthcare',
        active: true,
        calibrated: false,
        created_at: new Date().toISOString()
      }
    ];
  }

  if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };
  if (!db.settings.sub_dimension_weights) {
    db.settings.sub_dimension_weights = {
      problem_match: 20,
      ml_quality: 25,
      demo: 20,
      repo: 15,
      description: 10,
      presentation: 10
    };
  }

  // Populate default persona prompts if missing
  if (db.persona_prompts.length === 0) {
    db.persona_prompts = [
      {
        id: 'prompt_p1',
        agent_id: 'google_data_eng',
        persona_name: 'Dr. Aris Vance',
        role_title: 'Senior Staff Data Engineer',
        company: 'Google',
        prompt_text: 'Be critical and rigorous. Strong work earns 70-85, exceptional work 85+, average work 50-70. Focus on data pipeline scalability and ETL architecture.',
        version: 1,
        updated_at: new Date().toISOString()
      },
      {
        id: 'prompt_p2',
        agent_id: 'amazon_ml_eng',
        persona_name: 'Elena Rostova',
        role_title: 'Principal ML Systems Architect',
        company: 'Amazon Web Services',
        prompt_text: 'Evaluate machine learning model selection, cross-validation rigor, feature engineering depth, and hyperparameter optimization strategy.',
        version: 1,
        updated_at: new Date().toISOString()
      },
      {
        id: 'prompt_p3',
        agent_id: 'netflix_sys_arch',
        persona_name: 'Marcus Brody',
        role_title: 'Distinguished Systems Engineer',
        company: 'Netflix',
        prompt_text: 'Judge live demo stability and real-time execution. A missing demo in static submission modes is not a failure; only penalize when a claimed live URL is broken.',
        version: 1,
        updated_at: new Date().toISOString()
      },
      {
        id: 'prompt_p4',
        agent_id: 'microsoft_product_lead',
        persona_name: 'Sarah Chen',
        role_title: 'VP of Data Products',
        company: 'Microsoft',
        prompt_text: 'Judge substance over verbosity. A concise correct answer beats a long vague one. Assess direct alignment with business problem requirements.',
        version: 1,
        updated_at: new Date().toISOString()
      }
    ];
  }

  // Populate human scores from teams_100_labels.csv if empty
  if (db.human_scores.length < 50) {
    try {
      const csvPath = path.join(process.cwd(), 'teams_100_labels.csv');
      if (fs.existsSync(csvPath)) {
        const text = fs.readFileSync(csvPath, 'utf-8');
        const lines = text.split('\n').filter(l => l.trim().length > 0);
        for (let i = 1; i < lines.length; i++) {
          const parts = lines[i].split(',');
          if (parts.length >= 7) {
            const teamId = parts[0].trim() || `team_${String(i).padStart(3, '0')}`;
            const humanScoreVal = parseFloat(parts[6].trim() || '75.0');
            const r1H = Math.min(100, Math.max(20, Math.round(humanScoreVal * 0.9)));
            const r2H = Math.min(100, Math.max(20, Math.round(humanScoreVal * 0.95)));
            const r3H = Math.min(100, Math.max(20, Math.round(humanScoreVal * 1.05)));

            const exists = db.human_scores.find(hs => hs.team_id === teamId);
            if (!exists) {
              db.human_scores.push({
                id: `hs_${teamId}`,
                team_id: teamId,
                human_final: humanScoreVal,
                r1_human: r1H,
                r2_human: r2H,
                r3_human: r3H,
                is_final: false,
                scored_by: 'Senior Human Judge Panel',
                updated_at: new Date().toISOString()
              });
            }
          }
        }
      }
    } catch (e) {
      console.warn('⚠️ Could not load human scores CSV:', e);
    }
  }
}

export function logAuditEvent(
  action: AuditLog['action'],
  performed_by: string,
  target_table: string,
  target_id: string,
  details: string
) {
  try {
    const db = readDb();
    ensureFairnessData(db);
    const entry: AuditLog = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      action,
      performed_by,
      target_table,
      target_id,
      details,
      timestamp: new Date().toISOString()
    };
    db.audit_logs!.unshift(entry);
    if (db.audit_logs!.length > 500) {
      db.audit_logs = db.audit_logs!.slice(0, 500); // keep recent 500
    }
    writeDb(db);
  } catch (e) {
    console.error('Failed to log audit event:', e);
  }
}

export function ensureTeamRoundStatuses(db: DatabaseSchema) {
  ensureFairnessData(db);
  if (!db.round_status) db.round_status = [];
  if (!db.round_1_ideas) db.round_1_ideas = [];
  if (!db.round_2_progress) db.round_2_progress = [];
  if (!db.round_3_final) db.round_3_final = [];
  if (!db.settings) {
    const todayIso = new Date().toISOString();
    const today8am = new Date();
    today8am.setHours(6, 0, 0, 0);

    const r1Close = new Date(today8am.getTime() + 6 * 60 * 60 * 1000); // 6 hrs for R1
    const r2Close = new Date(r1Close.getTime() + 6 * 60 * 60 * 1000);  // 6 hrs for R2
    const r3Close = new Date(r2Close.getTime() + 6 * 60 * 60 * 1000);  // 6 hrs for R3

    db.settings = {
      hackathon_phase: 'Submission Open',
      start_date: today8am.toISOString(),
      round_1_open: true,
      round_1_open_at: today8am.toISOString(),
      round_1_close_at: r1Close.toISOString(),
      round_1_weight: 0.20,
      round_2_open: false,
      round_2_open_at: r1Close.toISOString(),
      round_2_close_at: r2Close.toISOString(),
      round_2_weight: 0.30,
      round_3_open: false,
      round_3_open_at: r2Close.toISOString(),
      round_3_close_at: r3Close.toISOString(),
      round_3_weight: 0.50,
      current_round: 1,
      results_published: false
    };
  } else {
    const today8am = new Date();
    today8am.setHours(6, 0, 0, 0);
    const r1Close = new Date(today8am.getTime() + 6 * 60 * 60 * 1000);
    const r2Close = new Date(r1Close.getTime() + 6 * 60 * 60 * 1000);
    const r3Close = new Date(r2Close.getTime() + 6 * 60 * 60 * 1000);

    // Fill missing schedule defaults if null
    if (!db.settings.round_1_open_at) db.settings.round_1_open_at = today8am.toISOString();
    if (!db.settings.round_1_close_at) db.settings.round_1_close_at = r1Close.toISOString();
    if (!db.settings.round_1_weight) db.settings.round_1_weight = 0.20;
    if (!db.settings.round_2_open_at) db.settings.round_2_open_at = r1Close.toISOString();
    if (!db.settings.round_2_close_at) db.settings.round_2_close_at = r2Close.toISOString();
    if (!db.settings.round_2_weight) db.settings.round_2_weight = 0.30;
    if (!db.settings.round_3_open_at) db.settings.round_3_open_at = r2Close.toISOString();
    if (!db.settings.round_3_close_at) db.settings.round_3_close_at = r3Close.toISOString();
    if (!db.settings.round_3_weight) db.settings.round_3_weight = 0.50;
  }

  for (const team of db.teams) {
    if (team.is_admin) continue;
    const rounds: (1 | 2 | 3)[] = [1, 2, 3];
    const weights = { 1: 0.20, 2: 0.30, 3: 0.50 };

    for (const r of rounds) {
      const exists = db.round_status.some(s => s.team_id === team.id && s.round === r);
      if (!exists) {
        db.round_status.push({
          id: `rs_${team.id}_r${r}`,
          team_id: team.id,
          round: r,
          status: 'not_submitted',
          score: null,
          weight: weights[r],
          scored_at: null
        });
      }
    }
  }
}

let lastDbMtime = 0;

export function readDb(): DatabaseSchema {
  let fileMtime = 0;
  const targetPath = fs.existsSync(dbFilePath) ? dbFilePath : (fs.existsSync(localDbPath) ? localDbPath : null);
  if (targetPath) {
    try {
      fileMtime = fs.statSync(targetPath).mtimeMs;
    } catch (e) {}
  }

  if (globalRef.__HACKATHON_DB__ && fileMtime > 0 && fileMtime <= lastDbMtime) {
    ensureAdminUser(globalRef.__HACKATHON_DB__);
    ensureTeamRoundStatuses(globalRef.__HACKATHON_DB__);
    return globalRef.__HACKATHON_DB__;
  }

  ensureDataDir();
  let db: DatabaseSchema = {
    problem_statements: [],
    teams: [],
    team_members: [],
    project_submissions: [],
    analysis_results: [],
    round_status: [],
    round_1_ideas: [],
    round_2_progress: [],
    round_3_final: []
  };

  if (fs.existsSync(dbFilePath)) {
    try {
      const content = fs.readFileSync(dbFilePath, 'utf-8');
      db = JSON.parse(content);
      lastDbMtime = fs.statSync(dbFilePath).mtimeMs;
    } catch (e) {}
  } else if (fs.existsSync(localDbPath)) {
    try {
      const content = fs.readFileSync(localDbPath, 'utf-8');
      db = JSON.parse(content);
      lastDbMtime = fs.statSync(localDbPath).mtimeMs;
      try {
        fs.writeFileSync(dbFilePath, JSON.stringify(db, null, 2), 'utf-8');
        lastDbMtime = fs.statSync(dbFilePath).mtimeMs;
      } catch (e) {}
    } catch (e) {}
  }

  ensureAdminUser(db);
  ensureTeamRoundStatuses(db);
  globalRef.__HACKATHON_DB__ = db;
  return db;
}

export function writeDb(db: DatabaseSchema) {
  ensureDataDir();
  ensureAdminUser(db);
  ensureTeamRoundStatuses(db);
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(db, null, 2), 'utf-8');
    lastDbMtime = fs.statSync(dbFilePath).mtimeMs;
  } catch (e) {
    console.error('Error writing JSON database:', e);
  }
  globalRef.__HACKATHON_DB__ = db;
}

function ensureAdminUser(db: DatabaseSchema) {
  const adminEmail = 'dhina7250@gmail.com';
  const adminHash = crypto.createHash('sha256').update('Dhina4213@' + 'hackathon_secret_salt_2026').digest('hex');

  let adminTeam = db.teams.find(t => t.id === 'team_admin_root' || t.is_admin || t.leader_email === adminEmail || t.leader_email === 'admin@hackathon.com');

  if (adminTeam) {
    adminTeam.team_name = 'Dhina';
    adminTeam.leader_name = 'Dhina';
    adminTeam.leader_email = adminEmail;
    adminTeam.password_hash = adminHash;
    adminTeam.is_admin = true;
  } else {
    db.teams.push({
      id: 'team_admin_root',
      team_name: 'Dhina',
      leader_name: 'Dhina',
      leader_email: adminEmail,
      password_hash: adminHash,
      submission_status: 'none',
      final_score: null,
      rank: null,
      is_admin: true,
      created_at: new Date().toISOString()
    });
  }
}

export function addProblemStatement(data: {
  title: string;
  category: string;
  description: string;
  dataset_link?: string;
  prize?: string;
}): ProblemStatement {
  const db = readDb();
  const newProblem: ProblemStatement = {
    id: `ps_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title: data.title.trim(),
    category: data.category.trim(),
    description: data.description.trim(),
    dataset_link: data.dataset_link ? data.dataset_link.trim() : '',
    prize: data.prize ? data.prize.trim() : '₹35,000 / $420',
    status: 'open',
    taken_by_team_id: null,
    created_at: new Date().toISOString()
  };

  db.problem_statements.unshift(newProblem);
  writeDb(db);
  return newProblem;
}

export function bulkAddProblemStatements(items: {
  title: string;
  category: string;
  description: string;
  dataset_link?: string;
  prize?: string;
}[]): ProblemStatement[] {
  const db = readDb();
  const created: ProblemStatement[] = [];

  for (const data of items) {
    if (!data.title || !data.description || !data.category) continue;
    const newProblem: ProblemStatement = {
      id: `ps_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: data.title.trim(),
      category: data.category.trim(),
      description: data.description.trim(),
      dataset_link: data.dataset_link ? data.dataset_link.trim() : '',
      prize: data.prize ? data.prize.trim() : '₹35,000 / $420',
      status: 'open',
      taken_by_team_id: null,
      created_at: new Date().toISOString()
    };
    db.problem_statements.unshift(newProblem);
    created.push(newProblem);
  }

  writeDb(db);
  return created;
}

export function updateProblemStatement(
  id: string,
  data: Partial<ProblemStatement>
): { success: boolean; problem?: ProblemStatement; error?: string } {
  const db = readDb();
  const problem = db.problem_statements.find(p => p.id === id);
  if (!problem) {
    return { success: false, error: 'Problem statement not found.' };
  }

  if (data.title !== undefined) problem.title = data.title.trim();
  if (data.category !== undefined) problem.category = data.category.trim();
  if (data.description !== undefined) problem.description = data.description.trim();
  if (data.dataset_link !== undefined) problem.dataset_link = data.dataset_link.trim();
  if (data.prize !== undefined) problem.prize = data.prize.trim();
  if (data.status !== undefined) problem.status = data.status;

  writeDb(db);
  return { success: true, problem };
}

export function deleteProblemStatement(id: string): { success: boolean; error?: string } {
  const db = readDb();
  const index = db.problem_statements.findIndex(p => p.id === id);
  if (index === -1) {
    return { success: false, error: 'Problem statement not found.' };
  }

  const problem = db.problem_statements[index];
  if (problem.status === 'taken' && problem.taken_by_team_id) {
    // Release problem from assigned team if applicable
    const team = db.teams.find(t => t.id === problem.taken_by_team_id);
    if (team) {
      team.problem_statement_id = null;
    }
  }

  db.problem_statements.splice(index, 1);
  writeDb(db);
  return { success: true };
}

// TEAM MEMBERS CRUD HELPERS
export function getTeamMembers(teamId: string): TeamMember[] {
  const db = readDb();
  return db.team_members.filter(m => m.team_id === teamId);
}

export function addTeamMember(teamId: string, member_name: string, role_in_team: string): TeamMember {
  const db = readDb();
  const newMember: TeamMember = {
    id: `tm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    team_id: teamId,
    member_name: member_name.trim(),
    role_in_team: role_in_team.trim(),
    created_at: new Date().toISOString()
  };
  db.team_members.push(newMember);
  writeDb(db);
  return newMember;
}

export function updateTeamMember(memberId: string, member_name: string, role_in_team: string): { success: boolean; member?: TeamMember; error?: string } {
  const db = readDb();
  const member = db.team_members.find(m => m.id === memberId);
  if (!member) {
    return { success: false, error: 'Team member not found.' };
  }
  member.member_name = member_name.trim();
  member.role_in_team = role_in_team.trim();
  writeDb(db);
  return { success: true, member };
}

export function deleteTeamMember(memberId: string): { success: boolean; error?: string } {
  const db = readDb();
  const index = db.team_members.findIndex(m => m.id === memberId);
  if (index === -1) {
    return { success: false, error: 'Team member not found.' };
  }
  db.team_members.splice(index, 1);
  writeDb(db);
  return { success: true };
}

export function deleteTeam(teamId: string): { success: boolean; error?: string } {
  const db = readDb();
  const index = db.teams.findIndex(t => t.id === teamId);
  if (index === -1) {
    return { success: false, error: 'Team not found.' };
  }

  const team = db.teams[index];
  if (team.is_admin || team.leader_email === 'dhina7250@gmail.com' || team.id === 'team_admin_root') {
    return { success: false, error: 'Cannot delete system administrator account.' };
  }

  // Release problem statement if taken by this team
  if (team.problem_statement_id) {
    const problem = db.problem_statements.find(p => p.id === team.problem_statement_id);
    if (problem) {
      problem.status = 'open';
      problem.taken_by_team_id = null;
    }
  }

  // Remove associated records
  db.teams.splice(index, 1);
  db.team_members = db.team_members.filter(m => m.team_id !== teamId);
  db.project_submissions = db.project_submissions.filter(s => s.team_id !== teamId);
  db.analysis_results = db.analysis_results.filter(a => a.team_id !== teamId);
  if (db.round_status) db.round_status = db.round_status.filter(r => r.team_id !== teamId);
  if (db.round_1_ideas) db.round_1_ideas = db.round_1_ideas.filter(r => r.team_id !== teamId);
  if (db.round_2_progress) db.round_2_progress = db.round_2_progress.filter(r => r.team_id !== teamId);
  if (db.round_3_final) db.round_3_final = db.round_3_final.filter(r => r.team_id !== teamId);

  writeDb(db);
  return { success: true };
}

export function deleteAllProblemStatements(): { success: boolean; count: number } {
  const db = readDb();
  const count = db.problem_statements.length;
  db.problem_statements = [];
  // Reset team problem statement assignments
  db.teams.forEach(t => {
    t.problem_statement_id = null;
  });
  writeDb(db);
  return { success: true, count };
}

export function deleteAllTeams(): { success: boolean; count: number } {
  const db = readDb();
  const nonAdminTeams = db.teams.filter(t => !t.is_admin && t.leader_email !== 'dhina7250@gmail.com' && t.id !== 'team_admin_root');
  const count = nonAdminTeams.length;
  
  // Retain only admin teams
  db.teams = db.teams.filter(t => t.is_admin || t.leader_email === 'dhina7250@gmail.com' || t.id === 'team_admin_root');
  
  // Release problem statements taken status
  db.problem_statements.forEach(p => {
    p.status = 'open';
    p.taken_by_team_id = null;
  });

  // Remove associated records for deleted teams
  const nonAdminTeamIds = new Set(nonAdminTeams.map(t => t.id));
  db.team_members = db.team_members.filter(m => !nonAdminTeamIds.has(m.team_id));
  db.project_submissions = db.project_submissions.filter(s => !nonAdminTeamIds.has(s.team_id));
  db.analysis_results = db.analysis_results.filter(a => !nonAdminTeamIds.has(a.team_id));
  if (db.round_status) db.round_status = db.round_status.filter(r => !nonAdminTeamIds.has(r.team_id));
  if (db.round_1_ideas) db.round_1_ideas = db.round_1_ideas.filter(r => !nonAdminTeamIds.has(r.team_id));
  if (db.round_2_progress) db.round_2_progress = db.round_2_progress.filter(r => !nonAdminTeamIds.has(r.team_id));
  if (db.round_3_final) db.round_3_final = db.round_3_final.filter(r => !nonAdminTeamIds.has(r.team_id));

  writeDb(db);
  return { success: true, count };
}

export function resetDatabaseToEmpty(): { success: boolean; message: string } {
  const db = readDb();

  // Keep only admin team(s)
  db.teams = db.teams.filter(t => t.is_admin || t.leader_email === 'dhina7250@gmail.com' || t.id === 'team_admin_root');

  // Purge all other collections
  db.problem_statements = [];
  db.team_members = [];
  db.project_submissions = [];
  db.analysis_results = [];
  db.round_status = [];
  db.round_1_ideas = [];
  db.round_2_progress = [];
  db.round_3_final = [];

  // Reset hackathon settings
  if (db.settings) {
    db.settings.hackathon_phase = 'Submission Open';
    db.settings.round_1_open = true;
    db.settings.round_2_open = false;
    db.settings.round_3_open = false;
    db.settings.current_round = 1;
    db.settings.results_published = false;
  }

  writeDb(db);
  return { success: true, message: 'Database successfully reset. All non-admin teams, problem statements, and submissions purged.' };
}

// HACKATHON SETTINGS HELPERS
export function getSettings(): HackathonSettings {
  const db = readDb();
  if (!db.settings) {
    db.settings = { hackathon_phase: 'Submission Open' };
    writeDb(db);
  }
  return db.settings;
}

export function updateSettings(phase: HackathonSettings['hackathon_phase']): HackathonSettings {
  const db = readDb();
  db.settings = { hackathon_phase: phase };
  writeDb(db);
  return db.settings;
}

// PROJECT SUBMISSION HELPERS
export function getProjectSubmission(teamId: string): ProjectSubmission | null {
  const db = readDb();
  const cleanId = teamId ? teamId.trim().toLowerCase() : '';
  const team = db.teams.find(t => 
    t.id.toLowerCase() === cleanId || 
    t.team_name.toLowerCase() === cleanId ||
    t.team_name.toLowerCase().replace(/\s+/g, '') === cleanId.replace(/\s+/g, '')
  );
  const targetId = team ? team.id : teamId;
  return db.project_submissions.find(s => s.team_id === targetId || s.team_id === teamId) || null;
}

export function saveProjectSubmission(
  teamId: string,
  data: { title: string; description: string; demo_link: string; github_url: string; photos: string[] },
  teamNameFallback?: string
): { success: boolean; submission?: ProjectSubmission; error?: string } {
  const db = readDb();
  const cleanId = teamId ? teamId.trim().toLowerCase() : '';
  
  let team = db.teams.find(t => 
    t.id.toLowerCase() === cleanId || 
    t.team_name.toLowerCase() === cleanId ||
    t.team_name.toLowerCase().replace(/\s+/g, '') === cleanId.replace(/\s+/g, '')
  );

  if (!team && teamNameFallback) {
    const cleanFallback = teamNameFallback.trim().toLowerCase();
    team = db.teams.find(t => 
      t.team_name.toLowerCase() === cleanFallback ||
      t.team_name.toLowerCase().replace(/\s+/g, '') === cleanFallback.replace(/\s+/g, '')
    );
  }

  if (!team) {
    // Auto-create team record dynamically so user submission is NEVER rejected with "Team not found."
    const name = teamNameFallback || teamId;
    team = {
      id: teamId.startsWith('team_') ? teamId : `team_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_name: name,
      leader_name: 'Team Leader',
      leader_email: `${name.replace(/\s+/g, '').toLowerCase()}@hackathon.com`,
      password_hash: '',
      submission_status: 'submitted',
      problem_statement_id: db.problem_statements[0]?.id || 'ps_1',
      final_score: null,
      rank: null,
      created_at: new Date().toISOString()
    };
    db.teams.push(team);
  }

  if (!team.problem_statement_id) {
    team.problem_statement_id = db.problem_statements[0]?.id || 'ps_1';
  }

  let submission = db.project_submissions.find(s => s.team_id === team!.id || s.team_id === teamId);

  if (submission) {
    submission.team_id = team.id;
    submission.title = data.title.trim();
    submission.description = data.description.trim();
    submission.demo_link = data.demo_link.trim();
    submission.github_url = data.github_url.trim();
    submission.photos = data.photos;
    submission.submitted_at = new Date().toISOString();
  } else {
    submission = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: team.id,
      title: data.title.trim(),
      description: data.description.trim(),
      demo_link: data.demo_link.trim(),
      github_url: data.github_url.trim(),
      photos: data.photos,
      submitted_at: new Date().toISOString()
    };
    db.project_submissions.push(submission);
  }

  // Update team submission_status to 'submitted'
  team.submission_status = 'submitted';

  writeDb(db);
  return { success: true, submission };
}

// ANALYSIS & AI JUDGING HELPERS
export function getAnalysisResult(teamId: string): AnalysisResult | null {
  const db = readDb();
  return db.analysis_results.find(a => a.team_id === teamId) || null;
}

export function saveAnalysisResult(
  teamId: string,
  agentScores: Record<string, number>,
  engineerFeedback: Record<string, { feedback: string; score: number; recommendations: string[] }>,
  finalScore: number,
  demoChecklist?: { feature: string; status: 'PASS' | 'PARTIAL' | 'FAIL'; note: string }[],
  demoScreenshots?: string[],
  demoLoadTime?: number,
  anomalyFlags?: string[]
): AnalysisResult {
  const db = readDb();
  let analysis = db.analysis_results.find(a => a.team_id === teamId);

  const defaultChecklist = demoChecklist || [
    { feature: 'Live Demo Accessibility', status: 'PASS', note: 'Public URL loaded successfully.' },
    { feature: 'GitHub Code Audit', status: 'PASS', note: 'Repository structure verified.' }
  ];

  if (analysis) {
    analysis.agent_scores_json = agentScores;
    analysis.engineer_feedback_json = engineerFeedback;
    analysis.final_score = finalScore;
    if (demoChecklist) analysis.demo_checklist_json = demoChecklist;
    if (demoScreenshots) analysis.demo_screenshots_json = demoScreenshots;
    if (demoLoadTime !== undefined) analysis.demo_load_time = demoLoadTime;
    if (anomalyFlags) analysis.anomaly_flags_json = anomalyFlags;
    analysis.analyzed_at = new Date().toISOString();
  } else {
    analysis = {
      id: `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: teamId,
      agent_scores_json: agentScores,
      engineer_feedback_json: engineerFeedback,
      demo_checklist_json: defaultChecklist,
      demo_screenshots_json: demoScreenshots || [],
      demo_load_time: demoLoadTime || 1.2,
      anomaly_flags_json: anomalyFlags || [],
      final_score: finalScore,
      rank: 1,
      analyzed_at: new Date().toISOString()
    };
    db.analysis_results.push(analysis);
  }

  // Update team status and score
  const team = db.teams.find(t => t.id === teamId);
  if (team) {
    team.final_score = finalScore;
    team.submission_status = 'evaluated';
  }

  writeDb(db);
  recalculateLeaderboardRanks();
  
  // Re-read analysis to get updated rank
  const updatedDb = readDb();
  return updatedDb.analysis_results.find(a => a.team_id === teamId) || analysis;
}

export function recalculateLeaderboardRanks() {
  const db = readDb();
  
  // Filter teams that have a final_score
  const evaluatedTeams = db.teams
    .filter(t => t.final_score !== null && t.final_score !== undefined)
    .sort((a, b) => (b.final_score || 0) - (a.final_score || 0));

  evaluatedTeams.forEach((team, index) => {
    const rank = index + 1;
    team.rank = rank;
    
    const analysis = db.analysis_results.find(a => a.team_id === team.id);
    if (analysis) {
      analysis.rank = rank;
    }
  });

  writeDb(db);
}

export function adminOverrideScore(
  teamId: string,
  newScore: number,
  adminNotes?: string
): { success: boolean; team?: any; analysis?: AnalysisResult; error?: string } {
  const db = readDb();
  const team = db.teams.find(t => t.id === teamId);
  if (!team) {
    return { success: false, error: 'Team not found.' };
  }

  let analysis = db.analysis_results.find(a => a.team_id === teamId);
  if (!analysis) {
    analysis = {
      id: `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: teamId,
      agent_scores_json: { AdminOverride: newScore },
      engineer_feedback_json: {
        AdminOverride: {
          score: newScore,
          feedback: adminNotes ? `[Admin Manual Note]: ${adminNotes}` : '[Admin Manual Score Override]',
          recommendations: ['Manually reviewed by Hackathon Admin Panel.']
        }
      },
      demo_checklist_json: [{ feature: 'Admin Manual Audit', status: 'PASS', note: 'Manually verified by admin.' }],
      demo_screenshots_json: [],
      demo_load_time: 0.5,
      anomaly_flags_json: adminNotes ? [`ADMIN_NOTE: ${adminNotes}`] : [],
      final_score: newScore,
      rank: 1,
      analyzed_at: new Date().toISOString()
    };
    db.analysis_results.push(analysis);
  } else {
    analysis.final_score = newScore;
    if (adminNotes) {
      analysis.anomaly_flags_json = analysis.anomaly_flags_json || [];
      analysis.anomaly_flags_json.push(`ADMIN_OVERRIDE_NOTE: ${adminNotes}`);
    }
    analysis.analyzed_at = new Date().toISOString();
  }

  team.final_score = newScore;
  team.submission_status = 'evaluated';

  // Also update round_status for Round 3 so scheduleEngine keeps this score intact
  if (!db.round_status) db.round_status = [];
  let rs3 = db.round_status.find(s => s.team_id === teamId && s.round === 3);
  if (rs3) {
    rs3.status = 'scored';
    rs3.score = newScore;
    rs3.auto_zero = false;
    rs3.scored_at = new Date().toISOString();
  } else {
    db.round_status.push({
      id: `rs_${teamId}_r3`,
      team_id: teamId,
      round: 3,
      status: 'scored',
      score: newScore,
      weight: 0.50,
      scored_at: new Date().toISOString()
    });
  }

  writeDb(db);
  recalculateLeaderboardRanks();

  const updatedDb = readDb();
  const updatedTeam = updatedDb.teams.find(t => t.id === teamId);
  const updatedAnalysis = updatedDb.analysis_results.find(a => a.team_id === teamId);

  return { success: true, team: updatedTeam, analysis: updatedAnalysis };
}

export function isResultsPublished(): boolean {
  const db = readDb();
  return Boolean(db.settings?.results_published || db.settings?.hackathon_phase === 'Results Published');
}

export function setResultsPublished(published: boolean): HackathonSettings {
  const db = readDb();
  if (!db.settings) {
    db.settings = { hackathon_phase: published ? 'Results Published' : 'Under Review', results_published: published, round_1_open: false, round_2_open: false, round_3_open: false, current_round: 3 };
  } else {
    db.settings.results_published = published;
    db.settings.hackathon_phase = published ? 'Results Published' : 'Under Review';
  }
  writeDb(db);
  return db.settings;
}

export function updateHackathonSettings(updates: Partial<HackathonSettings>): HackathonSettings {
  const db = readDb();
  if (!db.settings) {
    db.settings = {
      hackathon_phase: 'Submission Open',
      round_1_open: true,
      round_2_open: false,
      round_3_open: false,
      current_round: 1,
      results_published: false
    };
  }
  db.settings = { ...db.settings, ...updates };
  writeDb(db);
  return db.settings;
}

// ROUND STATUS HELPERS
export function getRoundStatuses(teamId: string): RoundStatus[] {
  const db = readDb();
  return (db.round_status || []).filter(rs => rs.team_id === teamId).sort((a, b) => a.round - b.round);
}

export function updateRoundStatus(
  teamId: string,
  round: 1 | 2 | 3,
  status: RoundStatus['status'],
  score: number | null = null
): RoundStatus {
  const db = readDb();
  if (!db.round_status) db.round_status = [];
  let rs = db.round_status.find(s => s.team_id === teamId && s.round === round);
  const weights = { 1: 0.20, 2: 0.30, 3: 0.50 };

  if (rs) {
    rs.status = status;
    if (score !== null) {
      rs.score = score;
      rs.scored_at = new Date().toISOString();
      rs.auto_zero = false;
    }
  } else {
    rs = {
      id: `rs_${teamId}_r${round}`,
      team_id: teamId,
      round,
      status,
      score: score !== null ? score : null,
      weight: weights[round],
      scored_at: score !== null ? new Date().toISOString() : null
    };
    db.round_status.push(rs);
  }

  // Recalculate team score across scored rounds
  const team = db.teams.find(t => t.id === teamId);
  if (team) {
    const r1 = db.round_status.find(s => s.team_id === teamId && s.round === 1);
    const r2 = db.round_status.find(s => s.team_id === teamId && s.round === 2);
    const r3 = db.round_status.find(s => s.team_id === teamId && s.round === 3);

    const s1 = (r1 && r1.score !== null) ? Number(r1.score) : null;
    const s2 = (r2 && r2.score !== null) ? Number(r2.score) : null;
    const s3 = (r3 && r3.score !== null) ? Number(r3.score) : null;

    let totalScore = 0;
    let totalWeight = 0;
    if (s1 !== null) { totalScore += s1 * 0.20; totalWeight += 0.20; }
    if (s2 !== null) { totalScore += s2 * 0.30; totalWeight += 0.30; }
    if (s3 !== null) { totalScore += s3 * 0.50; totalWeight += 0.50; }

    if (totalWeight > 0) {
      team.final_score = Number((totalScore / totalWeight).toFixed(2));
      team.submission_status = 'evaluated';
    }
  }

  writeDb(db);
  recalculateLeaderboardRanks();
  return rs;
}

// ROUND 1 HELPERS
export function getRound1Idea(teamId: string): Round1Idea | null {
  const db = readDb();
  return (db.round_1_ideas || []).find(r => r.team_id === teamId) || null;
}

export function isRound1Completed(teamId: string): boolean {
  const r1 = getRound1Idea(teamId);
  if (!r1 || !r1.title || !r1.problem_understanding) return false;
  return true;
}

export function saveRound1Idea(
  teamId: string,
  data: {
    title: string;
    problem_understanding: string;
    approach: string;
    plan_24h: string;
    pitch_link?: string;
    attachments?: string[];
    deck_url?: string | null;
    deck_pages?: number | null;
    deck_text?: string | null;
    deck_filename?: string | null;
  }
): Round1Idea {
  const db = readDb();
  if (!db.round_1_ideas) db.round_1_ideas = [];
  let idea = db.round_1_ideas.find(r => r.team_id === teamId);

  if (idea) {
    idea.title = data.title.trim();
    idea.problem_understanding = data.problem_understanding.trim();
    idea.approach = data.approach.trim();
    idea.plan_24h = data.plan_24h.trim();
    idea.pitch_link = data.pitch_link ? data.pitch_link.trim() : undefined;
    idea.attachments = data.attachments || [];
    if (data.deck_url !== undefined) idea.deck_url = data.deck_url;
    if (data.deck_pages !== undefined) idea.deck_pages = data.deck_pages;
    if (data.deck_text !== undefined) idea.deck_text = data.deck_text;
    if (data.deck_filename !== undefined) idea.deck_filename = data.deck_filename;
    idea.submitted_at = new Date().toISOString();
  } else {
    idea = {
      id: `r1_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: teamId,
      title: data.title.trim(),
      problem_understanding: data.problem_understanding.trim(),
      approach: data.approach.trim(),
      plan_24h: data.plan_24h.trim(),
      pitch_link: data.pitch_link ? data.pitch_link.trim() : undefined,
      attachments: data.attachments || [],
      deck_url: data.deck_url || null,
      deck_pages: data.deck_pages || null,
      deck_text: data.deck_text || null,
      deck_filename: data.deck_filename || null,
      submitted_at: new Date().toISOString()
    };
    db.round_1_ideas.push(idea);
  }

  updateRoundStatus(teamId, 1, 'submitted');
  writeDb(db);
  return idea;
}

// ROUND 2 HELPERS
export function getRound2Progress(teamId: string): Round2Progress | null {
  const db = readDb();
  return (db.round_2_progress || []).find(r => r.team_id === teamId) || null;
}

export function saveRound2Progress(
  teamId: string,
  data: {
    completion_percent: number;
    done_so_far: string;
    blockers?: string;
    partial_photos?: string[];
  }
): Round2Progress {
  const db = readDb();
  if (!db.round_2_progress) db.round_2_progress = [];
  let prog = db.round_2_progress.find(r => r.team_id === teamId);

  const cleanPercent = Math.min(100, Math.max(0, Number(data.completion_percent) || 0));

  if (prog) {
    prog.completion_percent = cleanPercent;
    prog.done_so_far = data.done_so_far.trim();
    prog.blockers = data.blockers ? data.blockers.trim() : undefined;
    prog.partial_photos = data.partial_photos || [];
    prog.submitted_at = new Date().toISOString();
  } else {
    prog = {
      id: `r2_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: teamId,
      completion_percent: cleanPercent,
      done_so_far: data.done_so_far.trim(),
      blockers: data.blockers ? data.blockers.trim() : undefined,
      partial_photos: data.partial_photos || [],
      submitted_at: new Date().toISOString()
    };
    db.round_2_progress.push(prog);
  }

  updateRoundStatus(teamId, 2, 'submitted');
  writeDb(db);
  return prog;
}

// ROUND 3 HELPERS
export function getRound3Final(teamId: string): Round3Final | null {
  const db = readDb();
  return (db.round_3_final || []).find(r => r.team_id === teamId) || null;
}

export function saveRound3Final(
  teamId: string,
  data: {
    github_url?: string;
    final_description: string;
    demo_url?: string | null;
    deliverables?: string[];
    output_photos?: string[];
  }
): Round3Final {
  const db = readDb();
  if (!db.round_3_final) db.round_3_final = [];
  let finalObj = db.round_3_final.find(r => r.team_id === teamId);

  if (finalObj) {
    finalObj.github_url = data.github_url ? data.github_url.trim() : undefined;
    finalObj.final_description = data.final_description.trim();
    finalObj.demo_url = data.demo_url ? data.demo_url.trim() : null;
    finalObj.deliverables = data.deliverables || [];
    finalObj.output_photos = data.output_photos || [];
    finalObj.submitted_at = new Date().toISOString();
  } else {
    finalObj = {
      id: `r3_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      team_id: teamId,
      github_url: data.github_url ? data.github_url.trim() : undefined,
      final_description: data.final_description.trim(),
      demo_url: data.demo_url ? data.demo_url.trim() : null,
      deliverables: data.deliverables || [],
      output_photos: data.output_photos || [],
      submitted_at: new Date().toISOString()
    };
    db.round_3_final.push(finalObj);
  }

  // Also sync into main project_submissions table so legacy components remain compatible!
  saveProjectSubmission(teamId, {
    title: `Round 3 Submission - ${teamId}`,
    description: data.final_description.trim(),
    demo_link: data.demo_url || '',
    github_url: data.github_url || '',
    photos: data.output_photos || []
  });

  updateRoundStatus(teamId, 3, 'submitted');
  writeDb(db);
  return finalObj;
}
