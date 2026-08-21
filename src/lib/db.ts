import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'hackathon.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Initialize database tables
export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS problem_statements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      dataset_link TEXT NOT NULL,
      prize TEXT NOT NULL,
      status TEXT DEFAULT 'open', -- 'open' | 'taken'
      taken_by_team_id TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (taken_by_team_id) REFERENCES teams (id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      team_name TEXT UNIQUE NOT NULL,
      leader_name TEXT NOT NULL,
      leader_email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      phone TEXT,
      problem_statement_id TEXT UNIQUE,
      submission_status TEXT DEFAULT 'not_started', -- 'not_started' | 'submitted' | 'evaluated'
      final_score REAL DEFAULT 0,
      rank INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (problem_statement_id) REFERENCES problem_statements (id)
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      member_name TEXT NOT NULL,
      role_in_team TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (team_id) REFERENCES teams (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_submissions (
      id TEXT PRIMARY KEY,
      team_id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      demo_link TEXT NOT NULL,
      github_url TEXT NOT NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (team_id) REFERENCES teams (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_photos (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      caption TEXT,
      FOREIGN KEY (submission_id) REFERENCES project_submissions (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS analysis_results (
      id TEXT PRIMARY KEY,
      team_id TEXT UNIQUE NOT NULL,
      agent_scores_json TEXT NOT NULL,
      engineer_feedback_json TEXT NOT NULL,
      demo_checklist_json TEXT NOT NULL,
      demo_screenshots_json TEXT NOT NULL,
      demo_load_time INTEGER DEFAULT 0,
      anomaly_flags_json TEXT NOT NULL,
      final_score REAL NOT NULL,
      rank INTEGER DEFAULT 0,
      analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (team_id) REFERENCES teams (id) ON DELETE CASCADE
    );
  `);
}

// Auto init on import
initDb();

export default db;
