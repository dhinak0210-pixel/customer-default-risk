import { runEvaluation } from './lib/judge/orchestrator.js';
import { readDb } from './src/lib/jsonDb';

async function testOrchestratorPipeline() {
  console.log('============================================================');
  console.log('🧪 TESTING MULTI-AGENT DAG ORCHESTRATOR PIPELINE');
  console.log('============================================================\n');

  const db = readDb();
  const targetTeam = db.teams.find(t => db.project_submissions.some(s => s.team_id === t.id)) || db.teams[0];

  if (!targetTeam) {
    console.error('❌ No team found for orchestrator test.');
    process.exit(1);
  }

  console.log(`Targeting Team: "${targetTeam.team_name}" (${targetTeam.id})\n`);

  try {
    const scorecard = await runEvaluation(targetTeam.id, { runId: 'test_run_001' });

    console.log('\n============================================================');
    console.log('📊 ORCHESTRATOR EXECUTION RESULT SUMMARY');
    console.log('============================================================');
    console.log('• Run ID:           ', scorecard.run_id);
    console.log('• Final Score:      ', scorecard.final_score, '/ 100');
    console.log('• Run Status:       ', scorecard.run_status);
    console.log('• Execution Time:   ', scorecard.duration_seconds, 'seconds');
    console.log('• Total Agents Run: ', scorecard.run_log.length);

    console.log('\n📋 Agent Execution Log Breakdown:');
    scorecard.run_log.forEach((log, i) => {
      console.log(`  ${i+1}. [${log.agent}] - Status: ${log.status} | Duration: ${log.durationMs}ms | Score: ${log.score}`);
    });

    console.log('\n============================================================');
    console.log('🎉 SUCCESS: Multi-Agent Orchestrator execution verified!');
    console.log('============================================================\n');
  } catch (err) {
    console.error('❌ Orchestrator execution test failed:', err);
    process.exit(1);
  }
}

testOrchestratorPipeline();
