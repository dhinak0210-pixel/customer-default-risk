const { readDb, writeDb } = await import('./src/lib/jsonDb.ts');
import { evaluateTeam } from './lib/judge/judge.js';

async function runPipelineTest() {
  console.log('--- 🧪 RUNNING MULTI-AGENT JUDGE PIPELINE TEST (Plan v5) ---');

  const db = readDb();
  const testTeamId = 'team_test_v5_demo';

  // 1. Ensure test team exists
  let team = db.teams.find(t => t.id === testTeamId);
  if (!team) {
    team = {
      id: testTeamId,
      team_name: 'Alpha Analytics V5',
      leader_name: 'Jane Doe',
      leader_email: 'jane.v5@alphaanalytics.io',
      password_hash: '',
      submission_status: 'submitted',
      problem_statement_id: db.problem_statements[0]?.id || 'ps_1',
      final_score: null,
      rank: null,
      created_at: new Date().toISOString()
    };
    db.teams.push(team);
  }

  // 2. Ensure test project submission exists with real public demo & github URL
  let submission = db.project_submissions.find(s => s.team_id === testTeamId);
  if (!submission) {
    submission = {
      id: `sub_${Date.now()}`,
      team_id: testTeamId,
      title: 'Predictive Demand & Supply Chain Optimizer',
      description: 'We built a high-throughput machine learning demand forecasting engine leveraging XGBoost and LightGBM models trained on 250,000 retail transaction logs. Optimized feature scaling, categorical embeddings, and hyperparameter tuning to achieve 94.2% accuracy. Integrated an executive Streamlit dashboard for real-time inventory reorder triggers.',
      demo_link: 'https://churnshield-demo.vercel.app',
      github_url: 'https://github.com/neuralpulse/churnshield-telecom-ai',
      photos: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71'],
      submitted_at: new Date().toISOString()
    };
    db.project_submissions.push(submission);
  }

  writeDb(db);

  // 3. Execute evaluateTeam
  try {
    console.log(`\nExecuting evaluateTeam("${testTeamId}")...\n`);
    const scorecard = await evaluateTeam(testTeamId);

    console.log('\n============================================================');
    console.log('🎉 EVALUATION PIPELINE EXECUTED SUCCESSFULLY!');
    console.log('============================================================');
    console.log('Team Name:', scorecard.team_name);
    console.log('Final Score:', scorecard.final_score, '/ 100');
    console.log('\n--- 📊 Agent Scores Breakdown ---');
    console.dir(scorecard.agent_scores, { depth: null });
    console.log('\n--- 🌐 Playwright Demo Test ---');
    console.log('Demo Loads:', scorecard.demo_test.demo_loads);
    console.log('Load Time:', scorecard.demo_test.load_time_seconds, 'seconds');
    console.log('Page Title:', scorecard.demo_test.page_title);
    console.log('Checklist Items:', scorecard.demo_test.feature_checklist_json.length);
    console.log('\n--- ⚠️ Anomaly Flags Detected ---');
    console.dir(scorecard.anomaly_flags, { depth: null });
    console.log('============================================================\n');

  } catch (err) {
    console.error('❌ Evaluation Pipeline Error:', err);
  }
}

runPipelineTest();
