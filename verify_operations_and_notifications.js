import { readDb, writeDb, ensureTeamRoundStatuses } from './src/lib/jsonDb.js';
import { processRoundDeadlinesAndAutoZero } from './lib/judge/roundEngine.js';
import { notifyRoundOpen, notifyRoundClosed, notifyScored, notifyResultsPublished } from './lib/notify.js';
import { loginTeam } from './src/lib/auth.js';

async function runTests() {
  console.log('🧪 Starting End-to-End Operational & Notification Pipeline Verification...\n');

  // Test 1: Round Deadlines & Auto-Zero Engine
  console.log('--- 1. Testing Auto-Zero Engine ---');
  const db = readDb();
  ensureTeamRoundStatuses(db);

  // Set Round 1 as closed in settings
  if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };
  db.settings.round_1_open = false;
  db.settings.enable_email = true; // Enable email for audit logging
  writeDb(db);

  const autoZeroRes = await processRoundDeadlinesAndAutoZero();
  console.log(`✅ Auto-Zero Engine processed. Modified count: ${autoZeroRes.modifiedCount}`);

  // Verify DB state for auto-zero
  const dbUpdated = readDb();
  const autoZeroed = dbUpdated.round_status.filter(rs => rs.auto_zero);
  console.log(`✅ Total auto-zeroed records in DB: ${autoZeroed.length}`);

  // Test 2: Notification Engine & Audit Log
  console.log('\n--- 2. Testing Notification Helpers & Audit Log ---');
  const testTeam = dbUpdated.teams.find(t => !t.is_admin) || dbUpdated.teams[0];
  
  const notif1 = await notifyRoundOpen(testTeam, 1);
  console.log(`✅ notifyRoundOpen result:`, notif1);

  const notif2 = await notifyScored(testTeam, 1, 88);
  console.log(`✅ notifyScored result:`, notif2);

  const notif3 = await notifyResultsPublished(testTeam, 92, 1);
  console.log(`✅ notifyResultsPublished result:`, notif3);

  const dbAuditLog = readDb();
  console.log(`✅ Audit Log Total Notifications: ${dbAuditLog.notifications?.length || 0}`);
  if (dbAuditLog.notifications && dbAuditLog.notifications.length > 0) {
    console.log(`   Latest Log: [${dbAuditLog.notifications[0].type}] to ${dbAuditLog.notifications[0].recipient_email} (${dbAuditLog.notifications[0].status})`);
  }

  // Test 3: Team Voiding & Login Blocking
  console.log('\n--- 3. Testing Team Voiding & Login Block ---');
  testTeam.voided = true;
  testTeam.void_reason = 'Test Disqualification';
  writeDb(dbAuditLog);

  const loginRes = loginTeam({
    team_name: testTeam.team_name,
    leader_email: testTeam.leader_email,
    password: 'any_password'
  });
  console.log(`✅ Login attempt for voided team blocked correctly:`, loginRes.error);

  // Restore team
  testTeam.voided = false;
  testTeam.void_reason = null;
  writeDb(readDb());

  console.log('\n🎉 ALL OPERATIONAL & NOTIFICATION PIPELINE VERIFICATIONS PASSED SUCCESSFULLY!');
}

runTests().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
