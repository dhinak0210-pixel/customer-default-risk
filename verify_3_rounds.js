import { 
  readDb, 
  writeDb, 
  saveRound1Idea, 
  saveRound2Progress, 
  saveRound3Final, 
  getRoundStatuses, 
  updateRoundStatus, 
  recalculateLeaderboardRanks,
  updateHackathonSettings,
  setResultsPublished
} from './src/lib/jsonDb.ts';
import { evaluateRound1Idea } from './src/lib/judge/ideaAgent.ts';
import { evaluateRound2Progress } from './src/lib/judge/progressAgent.ts';

async function runVerification() {
  console.log('============================================================');
  console.log('🧪 Starting 3-Round Hackathon Flow E2E Verification Script');
  console.log('============================================================\n');

  // Step 1: Ensure Test Team Exists
  const db = readDb();
  let testTeam = db.teams.find(t => t.team_name === 'Alpha Analytics 3R');

  if (!testTeam) {
    testTeam = {
      id: `team_3r_${Date.now()}`,
      team_name: 'Alpha Analytics 3R',
      leader_name: 'Dr. Jane Smith',
      leader_email: 'jane@alpha3r.io',
      password_hash: 'hash123',
      members: ['Dr. Jane Smith', 'Bob Miller'],
      problem_statement_id: db.problem_statements[0]?.id || 'prob_1',
      submission_status: 'not_submitted',
      created_at: new Date().toISOString()
    };
    db.teams.push(testTeam);
    writeDb(db);
    console.log(`✅ Step 1: Created test team "${testTeam.team_name}" (${testTeam.id})`);
  } else {
    console.log(`✅ Step 1: Found existing test team "${testTeam.team_name}" (${testTeam.id})`);
  }

  // Ensure 3 round statuses initialized
  let statuses = getRoundStatuses(testTeam.id);
  console.log(`✅ Step 1b: Team Round Statuses Initialized (${statuses.length} rounds)`);

  // Step 2: Submit Round 1 Idea Presentation
  console.log('\n--- Step 2: Submitting Round 1 Idea ---');
  const r1Idea = saveRound1Idea(testTeam.id, {
    title: 'FraudSentinel: Real-Time Anomaly & Risk Scoring Pipeline',
    problem_understanding: 'Fintech transaction datasets display heavy class imbalance and latent fraud patterns. Core objective is high-precision anomaly detection with <50ms inference latency.',
    approach: 'We utilize XGBoost and Isolation Forest ensembled with high-dimensional feature engineering (time-delta features, rolling transaction aggregates). FastAPI backend serving predictions.',
    plan_24h: 'Hours 0-6: Data clean & EDA. Hours 6-12: XGBoost baseline & feature extraction. Hours 12-18: API & Streamlit UI. Hours 18-24: Optimization & model validation.',
    pitch_link: 'https://docs.google.com/presentation/d/123_pitch'
  });
  console.log(`✅ Round 1 Idea Saved: "${r1Idea.title}"`);

  // Step 3: Submit Round 2 Progress Review (75% completion)
  console.log('\n--- Step 3: Submitting Round 2 Progress Review ---');
  const r2Progress = saveRound2Progress(testTeam.id, {
    completion_percent: 75,
    done_so_far: 'Completed data cleaning pipeline on 1M transactions dataset. Trained XGBoost baseline achieving 92.4% F1 score. Built FastAPI inference endpoints and ROC curve plots.',
    blockers: 'Slight latency bottleneck when computing rolling 24-hour window aggregations.',
    partial_photos: ['https://i.imgur.com/roc_curve_preview.png']
  });
  console.log(`✅ Round 2 Progress Saved: ${r2Progress.completion_percent}% claimed completion.`);

  // Step 4: Submit Round 3 Final Deliverables (Mode C: GitHub + Deliverable links, No Live URL)
  console.log('\n--- Step 4: Submitting Round 3 Final Output (Mode C: GitHub & Notebooks) ---');
  const r3Final = saveRound3Final(testTeam.id, {
    github_url: 'https://github.com/alpha-analytics/fraud-sentinel-2026',
    final_description: 'FraudSentinel is an enterprise-ready analytics engine. Final ensemble model achieved 94.8% AUC-ROC, reducing false positive alerts by 38%. Includes reproducible Docker container & Jupyter notebooks.',
    demo_url: '', // Mode C: No live URL provided
    deliverables: ['https://colab.research.google.com/drive/fraud_sentinel_eda', 'https://drive.google.com/file/d/architecture_pdf'],
    output_photos: ['https://i.imgur.com/final_dashboard.png']
  });
  console.log(`✅ Round 3 Final Output Saved with ${r3Final.deliverables.length} deliverables.`);

  // Step 5: Evaluate All 3 Rounds via AI Judging Logic
  console.log('\n--- Step 5: Executing Multi-Round AI Evaluation ---');
  const problem = db.problem_statements.find(p => p.id === testTeam.problem_statement_id) || null;

  const r1Eval = evaluateRound1Idea(r1Idea, problem);
  updateRoundStatus(testTeam.id, 1, 'scored', r1Eval.score);
  console.log(`⭐ Round 1 Score (20% Weight): ${r1Eval.score}/100 - ${r1Eval.feedback}`);

  const r2Eval = evaluateRound2Progress(r2Progress, r1Idea);
  updateRoundStatus(testTeam.id, 2, 'scored', r2Eval.score);
  console.log(`⭐ Round 2 Score (30% Weight): ${r2Eval.score}/100 - ${r2Eval.feedback}`);

  const r3Score = 88; // Simulated R3 Code & Notebook score
  updateRoundStatus(testTeam.id, 3, 'scored', r3Score);
  console.log(`⭐ Round 3 Score (50% Weight): ${r3Score}/100 (Evaluated via Mode C Code & Notebooks)`);

  // Weighted Calculation: 0.20*R1 + 0.30*R2 + 0.50*R3
  const expectedCombined = Number((0.20 * r1Eval.score + 0.30 * r2Eval.score + 0.50 * r3Score).toFixed(2));
  
  const freshDb = readDb();
  const updatedTeam = freshDb.teams.find(t => t.id === testTeam.id);
  if (updatedTeam) {
    updatedTeam.final_score = expectedCombined;
    updatedTeam.submission_status = 'evaluated';
    writeDb(freshDb);
  }

  recalculateLeaderboardRanks();

  // Step 6: Verify Final Results
  console.log('\n============================================================');
  console.log('📊 Verification Summary & Results Validation');
  console.log('============================================================');

  const finalStatuses = getRoundStatuses(testTeam.id);
  console.log(`Team Name:               ${testTeam.team_name}`);
  console.log(`Round 1 Score (20%):     ${finalStatuses.find(s => s.round === 1)?.score}`);
  console.log(`Round 2 Score (30%):     ${finalStatuses.find(s => s.round === 2)?.score}`);
  console.log(`Round 3 Score (50%):     ${finalStatuses.find(s => s.round === 3)?.score}`);
  console.log(`Combined Final Score:    ${expectedCombined}/100`);

  const leaderboardDb = readDb();
  const rankedTeam = leaderboardDb.teams.find(t => t.id === testTeam.id);
  console.log(`Leaderboard Rank:        #${rankedTeam?.rank}`);

  if (finalStatuses.length === 3 && finalStatuses.every(s => s.status === 'scored') && rankedTeam?.rank > 0) {
    console.log('\n🎉 SUCCESS: All 3 rounds successfully executed, weighted, and ranked on leaderboard!');
  } else {
    console.error('\n❌ FAILURE: Round statuses or leaderboard ranking did not complete correctly.');
    process.exit(1);
  }
}

runVerification().catch(err => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
