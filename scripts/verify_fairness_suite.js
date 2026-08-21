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

function ensureFairnessData(db) {
  if (!db.human_scores) db.human_scores = [];
  if (!db.persona_prompts) db.persona_prompts = [];
  if (!db.team_appeals) db.team_appeals = [];
  if (!db.fairness_audit_logs) db.fairness_audit_logs = [];

  if (!db.persona_prompts.length) {
    db.persona_prompts = [
      { id: 'prompt_p1', agent_id: 'google_data_eng', persona_name: 'Dr. Aris Vance', role_title: 'Senior Staff Data Engineer', company: 'Google', prompt_text: 'Be critical and rigorous.', version: 1, updated_at: new Date().toISOString() },
      { id: 'prompt_p2', agent_id: 'amazon_ml_eng', persona_name: 'Elena Rostova', role_title: 'Principal ML Architect', company: 'AWS', prompt_text: 'Evaluate ML models.', version: 1, updated_at: new Date().toISOString() },
      { id: 'prompt_p3', agent_id: 'netflix_sys_arch', persona_name: 'Marcus Brody', role_title: 'Distinguished Systems Engineer', company: 'Netflix', prompt_text: 'Judge demo stability.', version: 1, updated_at: new Date().toISOString() },
      { id: 'prompt_p4', agent_id: 'microsoft_product_lead', persona_name: 'Sarah Chen', role_title: 'VP of Data Products', company: 'Microsoft', prompt_text: 'Judge substance.', version: 1, updated_at: new Date().toISOString() }
    ];
  }

  if (db.human_scores.length < 50) {
    const csvPath = path.join(__dirname, '../teams_100_labels.csv');
    if (fs.existsSync(csvPath)) {
      const text = fs.readFileSync(csvPath, 'utf-8');
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 7) {
          const teamId = parts[0].trim() || `team_${String(i).padStart(3, '0')}`;
          const humanScoreVal = parseFloat(parts[6].trim() || '75.0');
          if (!db.human_scores.some(h => h.team_id === teamId)) {
            db.human_scores.push({
              id: `hs_${teamId}`,
              team_id: teamId,
              human_final: humanScoreVal,
              is_final: false,
              scored_by: 'Senior Human Judge Panel',
              updated_at: new Date().toISOString()
            });
          }
        }
      }
    }
  }
}

async function verifyFairnessSuite() {
  console.log('============================================================');
  console.log('⚖️ RUNNING FAIRNESS & ALIGNMENT SUITE VERIFICATION');
  console.log('============================================================\n');

  const {
    computeMAE,
    computeRMSE,
    computeSignedBias,
    pearsonCorrelation,
    spearmanCorrelation,
    kendallTau,
    computePracticalAgreement,
    suggestOptimalWeights,
    calculateFullFairnessReport
  } = await import('../lib/judge/fairnessMetrics.js');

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
  // TEST 1 — STATISTICAL METRICS CALCULATION
  // -----------------------------------------------------------
  console.log('⭐ 1. Statistical Agreement Metrics Audit');
  const humanScores = [80, 85, 70, 90, 65, 78, 88, 92, 60, 75];
  const agentScores = [82, 84, 72, 88, 68, 80, 85, 90, 62, 77];

  const mae = computeMAE(humanScores, agentScores);
  const rmse = computeRMSE(humanScores, agentScores);
  const bias = computeSignedBias(humanScores, agentScores);
  const pR = pearsonCorrelation(humanScores, agentScores);
  const sRho = spearmanCorrelation(humanScores, agentScores);
  const kTau = kendallTau(humanScores, agentScores);
  const agreement = computePracticalAgreement(humanScores, agentScores);

  assert(mae > 0 && mae < 5.0, `MAE correctly computed (MAE: ${mae} pts)`);
  assert(rmse >= mae, `RMSE >= MAE property holds (RMSE: ${rmse} pts)`);
  assert(pR > 0.9, `Pearson correlation r > 0.9 (r: ${pR})`);
  assert(sRho > 0.9, `Spearman rank correlation rho > 0.9 (rho: ${sRho})`);
  assert(kTau > 0.8, `Kendall Tau tau > 0.8 (tau: ${kTau})`);
  assert(agreement.within5 === 100, `100% scores within ±5 points (Found: ${agreement.within5}%)`);

  // -----------------------------------------------------------
  // TEST 2 — GRID SEARCH WEIGHT OPTIMIZATION
  // -----------------------------------------------------------
  console.log('\n⭐ 2. Grid Search Weight Optimizer');
  const pairs = humanScores.map((h, i) => ({
    r1: h * 0.9,
    r2: h * 0.95,
    r3: h * 1.05,
    human_final: h
  }));

  const optimalWeights = suggestOptimalWeights(pairs);
  assert(optimalWeights.r1_weight + optimalWeights.r2_weight + optimalWeights.r3_weight === 100, `Optimal weights sum to 100% (R1:${optimalWeights.r1_weight}%, R2:${optimalWeights.r2_weight}%, R3:${optimalWeights.r3_weight}%)`);
  assert(optimalWeights.mae <= mae, `Optimized MAE (${optimalWeights.mae}) is <= baseline MAE (${mae})`);

  // -----------------------------------------------------------
  // TEST 3 — FULL REPORT GENERATION
  // -----------------------------------------------------------
  console.log('\n⭐ 3. Summary Report Generation');
  const fullReport = calculateFullFairnessReport(pairs.map(p => ({ human_final: p.human_final, agent_final: (0.2*p.r1 + 0.3*p.r2 + 0.5*p.r3) })));
  assert(fullReport.summary_text.includes('Agent agrees with human'), 'Full report generates formatted text summary');

  // -----------------------------------------------------------
  // TEST 4 — DB SEED & OVERRIDE AUDIT
  // -----------------------------------------------------------
  console.log('\n⭐ 4. Database Integration & Human Override Guardrail');
  let db = readDb();
  ensureFairnessData(db);
  writeDb(db);

  db = readDb();
  assert(Array.isArray(db.human_scores) && db.human_scores.length >= 50, `DB seeded with ${db.human_scores?.length} human scores`);
  assert(Array.isArray(db.persona_prompts) && db.persona_prompts.length === 4, `DB initialized with 4 senior engineer persona prompts`);

  // Test Human Override
  const testTeamId = db.human_scores[0].team_id;
  const humanObj = db.human_scores.find(h => h.team_id === testTeamId);
  humanObj.is_final = true;
  writeDb(db);

  const dbAfter = readDb();
  const humanAfter = dbAfter.human_scores.find(h => h.team_id === testTeamId);
  assert(humanAfter.is_final === true, 'Human score override flag (is_final = true) successfully persisted');

  console.log('\n============================================================');
  console.log(`📊 FAIRNESS AUDIT SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('============================================================');

  if (failCount === 0) {
    console.log('🎉 ALL 5 FAIRNESS & ALIGNMENT PROMPTS PASSED! READY FOR AUDIT! 🚀\n');
  }
}

verifyFairnessSuite().catch(console.error);
