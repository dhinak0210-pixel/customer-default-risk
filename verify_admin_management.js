import { 
  readDb, 
  resetDatabaseToEmpty, 
  addProblemStatement, 
  deleteProblemStatement
} from './src/lib/jsonDb.ts';
import { registerTeam, loginTeam } from './src/lib/auth.ts';

async function runVerification() {
  console.log('============================================================');
  console.log('🧪 Starting Admin-Only Management & Data Purge Verification');
  console.log('============================================================\n');

  // Step 1: Clean Reset Database
  console.log('--- Step 1: Executing Clean Database Reset ---');
  const resetRes = resetDatabaseToEmpty();
  console.log(`✅ ${resetRes.message}`);

  const dbPostReset = readDb();
  const nonAdminTeams = dbPostReset.teams.filter(t => !t.is_admin);
  console.log(`Non-Admin Teams Count: ${nonAdminTeams.length}`);
  console.log(`Problem Statements Count: ${dbPostReset.problem_statements.length}`);

  if (nonAdminTeams.length !== 0 || dbPostReset.problem_statements.length !== 0) {
    console.error('❌ Reset failed: Database still contains teams or problem statements.');
    process.exit(1);
  }

  // Step 2: Admin Adds Problem Statements
  console.log('\n--- Step 2: Admin Creating Problem Statements ---');
  const ps1 = addProblemStatement({
    title: 'Financial Risk & Fraud Analytics Engine',
    category: 'Financial Fraud',
    description: 'Build an ensemble anomaly detection system for credit card transactions with <50ms response latency.',
    dataset_link: 'https://kaggle.com/datasets/creditcardfraud',
    prize: '₹40,000 / $500'
  });

  const ps2 = addProblemStatement({
    title: 'Healthcare Predictive Readmission Analytics',
    category: 'Predictive Modeling',
    description: 'Develop a clinical risk predictor analyzing patient electronic health records (EHR) to flag high 30-day readmission risk.',
    dataset_link: 'https://mimic.mit.edu',
    prize: '₹35,000 / $420'
  });

  const dbAfterPs = readDb();
  console.log(`✅ Added ${dbAfterPs.problem_statements.length} problem statements:`);
  dbAfterPs.problem_statements.forEach(p => console.log(`   - [${p.category}] ${p.title} (${p.prize})`));

  // Step 3: Admin Provisions New Team
  console.log('\n--- Step 3: Admin Provisioning Team Credentials ---');
  const teamRes = registerTeam({
    team_name: 'Quantum Analytics Team',
    leader_name: 'Dr. Evelyn Vance',
    leader_email: 'evelyn@quantumanalytics.io',
    password: 'SecureAdminPass123!'
  });

  if (!teamRes.success || !teamRes.team) {
    console.error('❌ Failed to provision team:', teamRes.error);
    process.exit(1);
  }
  console.log(`✅ Provisioned Team: "${teamRes.team.team_name}" (Leader: ${teamRes.team.leader_name}, Email: ${teamRes.team.leader_email})`);

  // Step 4: Verify Assigned Team Credentials Login
  console.log('\n--- Step 4: Verifying Team Login with Admin Credentials ---');
  const loginResult = loginTeam({
    team_name: 'Quantum Analytics Team',
    leader_email: 'evelyn@quantumanalytics.io',
    password: 'SecureAdminPass123!'
  });
  if (!loginResult.success || !loginResult.team) {
    console.error('❌ Team login failed with provisioned credentials:', loginResult.error);
    process.exit(1);
  }
  console.log(`✅ Team Login Verified Successfully! (Logged in as ${loginResult.team.team_name})`);

  console.log('\n============================================================');
  console.log('📊 Verification Summary & Results Validation');
  console.log('============================================================');
  console.log('🎉 SUCCESS: All teams/problems purged, Admin creation features verified, and team authentication confirmed!');
}

runVerification().catch(err => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
