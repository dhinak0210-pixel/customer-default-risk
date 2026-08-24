const { readDb, writeDb } = require('../src/lib/jsonDb.ts');

(async () => {
  try {
    const { evaluateTeam } = await import('../lib/judge/judge.js');
    console.log('Evaluating team_drlpdqx...');
    const result = await evaluateTeam('team_drlpdqx');
    console.log('✅ Re-evaluation complete!');
    console.log('Team:', result.team_name);
    console.log('Final Score:', result.final_score);
  } catch (e) {
    console.log('Evaluation notice:', e.message);
  }
})();
