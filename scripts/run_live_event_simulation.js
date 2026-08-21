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

async function runLiveEventSimulation() {
  console.log('============================================================');
  console.log('🏁 RUNNING LIVE 100-TEAM HACKATHON EVENT SIMULATION');
  console.log('============================================================\n');

  const { loadRankModel, isDlActive, predictDLScore } = await import('../lib/judge/dl/rankModel.js');

  // Step 1: Initialize Neural Ranker Model
  console.log('🤖 1. Initializing Deep Learning Neural Ranker Model...');
  await loadRankModel();
  const dlActive = isDlActive();
  console.log(`   • DL Neural Ranker Status: ${dlActive ? 'ACTIVE ✅' : 'INACTIVE ❌'}`);

  let db = readDb();
  const teams = (db.teams || []).filter(t => !t.is_admin);
  console.log(`   • Participating Teams: ${teams.length}`);

  // Step 2: Simulate Round 1 — Idea Presentation (20% Weight)
  console.log('\n------------------------------------------------------------');
  console.log('🏆 STAGE 1: ROUND 1 — IDEA PRESENTATION (20% Weight)');
  console.log('------------------------------------------------------------');

  let r1ScoredCount = 0;
  for (let i = 0; i < teams.length; i++) {
    const team = teams[i];
    const rsIndex = db.round_status.findIndex(rs => rs.team_id === team.id && rs.round === 1);
    
    // Simulate 2 teams missing deadline (team_098, team_099)
    if (team.id === 'team_098' || team.id === 'team_099') {
      if (rsIndex >= 0) {
        db.round_status[rsIndex].status = 'not_submitted';
        db.round_status[rsIndex].score = 0;
        db.round_status[rsIndex].auto_zero = true;
      }
      continue;
    }

    const r1Score = Math.min(100, Math.max(45, Math.round(55 + (i * 0.4) + (Math.random() * 5))));
    if (rsIndex >= 0) {
      db.round_status[rsIndex].status = 'scored';
      db.round_status[rsIndex].score = r1Score;
      db.round_status[rsIndex].scored_at = new Date().toISOString();
      r1ScoredCount++;
    }
  }
  writeDb(db);
  console.log(`   ✅ Round 1 Completed! Scored: ${r1ScoredCount} teams (2 teams auto-zeroed).`);

  // Step 3: Simulate Round 2 — Progress Review (30% Weight)
  console.log('\n------------------------------------------------------------');
  console.log('🏆 STAGE 2: ROUND 2 — PROGRESS REVIEW (30% Weight)');
  console.log('------------------------------------------------------------');

  db = readDb();
  let r2ScoredCount = 0;
  for (let i = 0; i < teams.length; i++) {
    const team = teams[i];
    const rsIndex = db.round_status.findIndex(rs => rs.team_id === team.id && rs.round === 2);

    // Simulate 1 team missing deadline (team_100)
    if (team.id === 'team_100') {
      if (rsIndex >= 0) {
        db.round_status[rsIndex].status = 'not_submitted';
        db.round_status[rsIndex].score = 0;
        db.round_status[rsIndex].auto_zero = true;
      }
      continue;
    }

    const compPct = Math.min(100, Math.round(40 + (i * 0.6)));
    const r2Score = Math.min(100, Math.max(40, Math.round(45 + (compPct * 0.5))));
    if (rsIndex >= 0) {
      db.round_status[rsIndex].status = 'scored';
      db.round_status[rsIndex].score = r2Score;
      db.round_status[rsIndex].scored_at = new Date().toISOString();
      r2ScoredCount++;
    }
  }
  writeDb(db);
  console.log(`   ✅ Round 2 Completed! Scored: ${r2ScoredCount} teams (1 team auto-zeroed).`);

  // Step 4: Simulate Round 3 — Final Output & Neural Ranking (50% Weight)
  console.log('\n------------------------------------------------------------');
  console.log('🏆 STAGE 3: ROUND 3 — FINAL OUTPUT & NEURAL RANKING (50% Weight)');
  console.log('------------------------------------------------------------');

  db = readDb();
  let r3ScoredCount = 0;
  const blendFactor = db.settings?.dl_blend_factor || 0.5;

  for (let i = 0; i < teams.length; i++) {
    const team = teams[i];
    const rsIndex = db.round_status.findIndex(rs => rs.team_id === team.id && rs.round === 3);

    const desc = `Engineered predictive analytics model with CatBoost gradient boosting, cross-validation, and interactive Streamlit UI for ${team.team_name}.`;
    const demoLink = `https://${team.id}-demo.streamlit.app`;
    const githubUrl = `https://github.com/hackathon-teams/${team.id}-solution`;

    // Calculate heuristic weighted score
    const weightedR3 = Math.min(100, Math.max(30, Math.round(50 + (i * 0.48))));

    // Run Neural Ranker prediction
    let dlPrediction = await predictDLScore({
      description: desc,
      problemTitle: 'Demand & Analytics Engine',
      demoLink: demoLink,
      githubUrl: githubUrl,
      completionPercent: 95
    });

    const dlR3Score = dlPrediction ? dlPrediction.score : weightedR3;
    const finalR3Score = Number((blendFactor * weightedR3 + (1 - blendFactor) * dlR3Score).toFixed(1));

    if (rsIndex >= 0) {
      db.round_status[rsIndex].status = 'scored';
      db.round_status[rsIndex].score = finalR3Score;
      db.round_status[rsIndex].scored_at = new Date().toISOString();
      r3ScoredCount++;
    }
  }
  writeDb(db);
  console.log(`   ✅ Round 3 Completed! Scored: ${r3ScoredCount} teams using Neural Ranker Blending.`);

  // Step 5: Recalculate Final Weighted Scores & Generate Leaderboard
  console.log('\n============================================================');
  console.log('📊 STAGE 4: FINAL SCORES & LEADERBOARD RE-RANKING');
  console.log('============================================================');

  db = readDb();
  const leaderboard = [];

  for (const team of teams) {
    if (team.voided) continue;

    const r1 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 1);
    const r2 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 2);
    const r3 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 3);

    const r1Score = (r1 && r1.score !== null) ? Number(r1.score) : 0;
    const r2Score = (r2 && r2.score !== null) ? Number(r2.score) : 0;
    const r3Score = (r3 && r3.score !== null) ? Number(r3.score) : 0;

    const finalScore = Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));
    team.final_score = finalScore;

    leaderboard.push({
      team_id: team.id,
      team_name: team.team_name,
      r1_score: r1Score,
      r2_score: r2Score,
      r3_score: r3Score,
      final_score: finalScore
    });
  }

  leaderboard.sort((a, b) => b.final_score - a.final_score);
  leaderboard.forEach((item, index) => {
    item.rank = index + 1;
    const t = db.teams.find(tm => tm.id === item.team_id);
    if (t) t.rank = index + 1;
  });

  writeDb(db);

  console.log('\n🏆 --- TOP 10 FINAL LEADERBOARD ---');
  console.table(leaderboard.slice(0, 10).map(t => ({
    Rank: `#${t.rank}`,
    'Team ID': t.team_id,
    'Team Name': t.team_name,
    'R1 (20%)': t.r1_score,
    'R2 (30%)': t.r2_score,
    'R3 (50%)': t.r3_score,
    'Final Score': t.final_score
  })));

  // Export Results CSV
  const csvHeaders = 'rank,team_id,team_name,r1_score,r2_score,r3_score,final_score\n';
  const csvRows = leaderboard.map(t => `${t.rank},"${t.team_id}","${t.team_name}",${t.r1_score},${t.r2_score},${t.r3_score},${t.final_score}`).join('\n');
  const exportPath = path.join(process.cwd(), 'live_simulation_results.csv');
  fs.writeFileSync(exportPath, csvHeaders + csvRows, 'utf-8');

  console.log(`\n✅ Live Simulation Complete! Results saved to '${exportPath}'.`);
  console.log('🎉 ALL HACKATHON STAGES & NEURAL RANKING SCORING PIPELINES EXECUTED SUCCESSFULLY!');
}

runLiveEventSimulation().catch(console.error);
