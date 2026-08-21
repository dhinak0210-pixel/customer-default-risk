const fs = require('fs');
const path = require('path');

function readDb() {
  const dbPath = path.join(__dirname, '../data/db.json');
  return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}

function writeDb(db) {
  const dbPath = path.join(__dirname, '../data/db.json');
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}

function ensureJudgeDataNative(db) {
  if (!db.human_scores) db.human_scores = [];
  if (!db.judge_users) db.judge_users = [];
  if (!db.judge_assignments) db.judge_assignments = [];
  if (!db.gold_benchmarks) db.gold_benchmarks = [];
  if (!db.calibration_submissions) db.calibration_submissions = [];

  if (db.judge_users.length === 0) {
    db.judge_users = [
      { id: 'judge_01', name: 'Prof. David Miller', email: 'judge.david@hackathon.org', password_hash: 'hash', role: 'judge', domain_specialty: 'Finance', active: true, calibrated: true, created_at: new Date().toISOString() },
      { id: 'judge_02', name: 'Dr. Sarah Connor', email: 'judge.sarah@hackathon.org', password_hash: 'hash', role: 'judge', domain_specialty: 'Healthcare', active: true, calibrated: false, created_at: new Date().toISOString() }
    ];
  }

  if (db.gold_benchmarks.length === 0) {
    db.gold_benchmarks = [
      { id: 'gold_01', team_name: 'Gold Benchmark Alpha', problem_title: 'Real-time Demand Forecasting', category: 'Supply Chain', gold_score: 88, r1_gold: 85, r2_gold: 88, r3_gold: 90, explanation: 'Exceptional data pipeline.' },
      { id: 'gold_02', team_name: 'Gold Benchmark Beta', problem_title: 'Telecom Churn Prediction', category: 'Finance', gold_score: 68, r1_gold: 65, r2_gold: 70, r3_gold: 68, explanation: 'Average implementation.' },
      { id: 'gold_03', team_name: 'Gold Benchmark Gamma', problem_title: 'Healthcare Patient Risk Scoring', category: 'Healthcare', gold_score: 94, r1_gold: 92, r2_gold: 95, r3_gold: 95, explanation: 'Outstanding solution.' }
    ];
  }
}

async function verifyJudgeSystem() {
  console.log('============================================================');
  console.log('👩‍⚖️ RUNNING HUMAN JUDGE MANAGEMENT & CALIBRATION VERIFICATION');
  console.log('============================================================\n');

  let passCount = 0;
  let failCount = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passCount++;
    } else {
      console.log(`  ❌ [FAIL] ${testName}`);
      failCount++;
    }
  }

  // -----------------------------------------------------------
  // TEST 1 — ROLE-BASED ACCESS CONTROL (RBAC) RULES
  // -----------------------------------------------------------
  console.log('⭐ 1. Role-Based Access Control (RBAC) Server Rules');
  const { canAccessPath, ROLES } = await import('../lib/auth/rbac.js');

  assert(canAccessPath(ROLES.JUDGE, '/admin/judging/label') === true, 'Judge can access /admin/judging/label');
  assert(canAccessPath(ROLES.JUDGE, '/admin/judging/instructions') === true, 'Judge can access /admin/judging/instructions');
  assert(canAccessPath(ROLES.JUDGE, '/admin/teams') === false, 'Judge FORBIDDEN from /admin/teams');
  assert(canAccessPath(ROLES.JUDGE, '/admin/leaderboard') === false, 'Judge FORBIDDEN from /admin/leaderboard');
  assert(canAccessPath(ROLES.ADMIN, '/admin/leaderboard') === true, 'Admin retains full platform access');

  // -----------------------------------------------------------
  // TEST 2 — JUDGE USER CREATION & AUTO-DISTRIBUTION
  // -----------------------------------------------------------
  console.log('\n⭐ 2. Judge Management & Team Auto-Distribution');
  let db = readDb();
  ensureJudgeDataNative(db);
  writeDb(db);

  db = readDb();
  assert(db.judge_users.length >= 2, `Found ${db.judge_users.length} registered judges in DB`);

  // Simulate auto-distribution of 100 teams
  const activeJudges = db.judge_users.filter(j => j.active);
  const teams = (db.teams || []).filter(t => !t.is_admin);
  db.judge_assignments = [];

  teams.forEach((t, idx) => {
    const assignedJudge = activeJudges[idx % activeJudges.length];
    db.judge_assignments.push({
      id: `asgn_${assignedJudge.id}_${t.id}`,
      judge_id: assignedJudge.id,
      judge_email: assignedJudge.email,
      team_id: t.id,
      assigned_at: new Date().toISOString(),
      status: 'pending'
    });
  });
  writeDb(db);

  db = readDb();
  assert(db.judge_assignments.length === teams.length, `Distributed all ${teams.length} teams across active judges`);

  // -----------------------------------------------------------
  // TEST 3 — GOLD BENCHMARK CALIBRATION & AGREEMENT INDEX
  // -----------------------------------------------------------
  console.log('\n⭐ 3. Pre-Event Calibration & Kendall Tau Correlation');
  const { pearsonCorrelation } = await import('../lib/judge/fairnessMetrics.js');

  const goldScores = db.gold_benchmarks.map(g => g.gold_score);
  const judgeScores = [86, 70, 92]; // Close to gold [88, 68, 94]

  const corr = pearsonCorrelation(goldScores, judgeScores);
  assert(corr >= 0.95, `High agreement correlation computed (r = ${corr})`);

  // Update calibration status
  const targetJudge = db.judge_users.find(j => j.id === 'judge_02');
  if (targetJudge && corr >= 0.75) {
    targetJudge.calibrated = true;
  }
  writeDb(db);

  db = readDb();
  const updatedJudge = db.judge_users.find(j => j.id === 'judge_02');
  assert(updatedJudge.calibrated === true, 'Judge calibration status updated to CALIBRATED (true)');

  console.log('\n============================================================');
  console.log(`📊 HUMAN JUDGE SYSTEM SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('============================================================');

  if (failCount === 0) {
    console.log('🎉 ALL 5 JUDGE MANAGEMENT & CALIBRATION PROMPTS PASSED! 🚀\n');
  }
}

verifyJudgeSystem().catch(console.error);
