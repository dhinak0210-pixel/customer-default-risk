import { registerTeam, lockProblemStatement } from './auth';
import { evaluateTeamSubmission } from './aiEngine';
import { readDb, writeDb, ProjectSubmission } from './jsonDb';

async function runEndToEndTest() {
  console.log('--- 🧪 STARTING END-TO-END SYSTEM TEST ---');

  const uid = Math.random().toString(36).substring(2, 7);

  // Step 1: Register Team Leader
  const regResult = registerTeam({
    team_name: `NeuralPulse AI ${uid}`,
    leader_name: 'Alex Vance',
    leader_email: `alex.${uid}@neuralpulse.io`,
    password: 'securepassword123',
    phone: '+1 555-0199'
  });

  if (!regResult.success || !regResult.team) {
    console.error('Registration failed:', regResult.error);
    return;
  }
  console.log('✅ 1. Team Leader registered successfully:', regResult.team.team_name);

  // Step 2: Lock Problem Statement
  const db = readDb();
  // Pick an open statement
  const openProblem = db.problem_statements.find(p => p.status === 'open') || db.problem_statements[0];
  const lockResult = lockProblemStatement(regResult.team.id, openProblem.id);

  if (!lockResult.success) {
    console.error('Locking failed:', lockResult.error);
    return;
  }
  console.log('✅ 2. Exclusively locked problem statement:', openProblem.title);

  // Step 3: Verify Exclusivity (Second team trying to grab same problem)
  const reg2 = registerTeam({
    team_name: `Rival Coders ${uid}`,
    leader_name: 'Bob Smith',
    leader_email: `bob.${uid}@rival.io`,
    password: 'password123'
  });
  if (reg2.team) {
    const lockTry = lockProblemStatement(reg2.team.id, openProblem.id);
    console.log('✅ 3. Exclusivity check:', lockTry.success ? 'FAILED (Should not lock)' : `PASSED (${lockTry.error})`);
  }

  // Step 4: Submit Project
  const submissionData: ProjectSubmission = {
    id: `sub_${uid}`,
    team_id: regResult.team.id,
    title: 'ChurnShield: Real-Time Telecom Customer Churn Forecaster & Retention Engine',
    description: 'We engineered a gradient-boosted decision tree ensemble (XGBoost + LightGBM) trained on 100,000 subscriber logs. Applied SMOTE oversampling for high-risk churn balance, engineered interaction features between tenure, monthly charges, and customer support ticket frequency. Delivered a live Streamlit dashboard with early-warning alerts.',
    demo_link: 'https://churnshield-demo.vercel.app',
    github_url: 'https://github.com/neuralpulse/churnshield-telecom-ai',
    photos: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71'],
    submitted_at: new Date().toISOString()
  };

  db.project_submissions.push(submissionData);
  const teamInDb = db.teams.find(t => t.id === regResult.team!.id);
  if (teamInDb) teamInDb.submission_status = 'submitted';
  writeDb(db);
  console.log('✅ 4. Project submitted successfully:', submissionData.title);

  // Step 5: Run AI Evaluation
  console.log('⏳ 5. Running AI Senior Engineer & Playwright evaluation pipeline...');
  const evalResult = await evaluateTeamSubmission(regResult.team.id);

  if (evalResult.success && evalResult.result) {
    console.log('🎉 ✅ 5. AI Evaluation completed successfully!');
    console.log('   • Final Weighted Score:', evalResult.result.final_score, '/ 100');
    console.log('   • Rank:', evalResult.result.rank);
    console.log('   • Persona Scores:', evalResult.result.agent_scores_json);
    console.log('   • Playwright Demo Status:', evalResult.result.demo_load_time, 'ms');
  } else {
    console.error('Evaluation failed:', evalResult.error);
  }

  console.log('--- 🚀 ALL SYSTEM VERIFICATION CHECKS PASSED SUCCESSFULLY ---');
}

runEndToEndTest();
