const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.join(__dirname, '../data/db.json');

const adminEmail = 'dhina7250@gmail.com';
const adminHash = crypto.createHash('sha256').update('Dhina4213@' + 'hackathon_secret_salt_2026').digest('hex');

const adminTeam = {
  id: 'team_admin_root',
  team_name: 'Hackathon Admin',
  leader_name: 'Platform Administrator',
  leader_email: adminEmail,
  password_hash: adminHash,
  submission_status: 'none',
  final_score: null,
  rank: null,
  is_admin: true,
  created_at: new Date().toISOString()
};

const cleanDb = {
  problem_statements: [],
  teams: [adminTeam],
  team_members: [],
  project_submissions: [],
  analysis_results: [],
  round_status: [],
  round_1_ideas: [],
  round_2_progress: [],
  round_3_final: [],
  judge_scores: [],
  human_scores: [],
  persona_prompts: [],
  team_appeals: [],
  fairness_audit_logs: [],
  judge_users: [],
  judge_assignments: [],
  gold_benchmarks: [],
  calibration_submissions: []
};

fs.writeFileSync(dbPath, JSON.stringify(cleanDb, null, 2), 'utf-8');
console.log('✅ Cleared all problem statements, teams, and submissions! Retained root Admin user (dhina7250@gmail.com).');
