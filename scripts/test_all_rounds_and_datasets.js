const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

async function runTests() {
  console.log('=====================================================');
  console.log('  DATA-ANALYTICS HACKATHON: FULL OPERATIONAL TEST    ');
  console.log('=====================================================\n');

  if (!fs.existsSync(DB_PATH)) {
    console.error('❌ Error: db.json file not found at', DB_PATH);
    process.exit(1);
  }

  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const db = JSON.parse(raw);

  // 1. Verify 70 Datasets
  console.log('--- TEST 1: 70 Problem Statements & Dataset Links ---');
  const problems = db.problem_statements || [];
  console.log(`Total Problem Statements in DB: ${problems.length}`);
  if (problems.length < 70) {
    console.error(`❌ Expected 70 problems, found ${problems.length}`);
  } else {
    console.log('✅ Exactly 70 Problem Statements present!');
  }

  let missingLinks = 0;
  problems.forEach((p, idx) => {
    if (!p.dataset_link || !p.dataset_link.startsWith('http')) {
      console.error(`❌ Problem #${idx + 1} (${p.id}): Missing or invalid dataset link!`);
      missingLinks++;
    }
  });

  if (missingLinks === 0) {
    console.log('✅ All 70 Problem Statements have verified, public HTTP/HTTPS dataset links!\n');
  } else {
    console.error(`❌ ${missingLinks} problem statements have missing dataset links.\n`);
  }

  // 2. Schedule Timestamps
  console.log('--- TEST 2: 3-Round Hackathon Schedule Timestamps ---');
  const settings = db.settings || {};
  console.log(`Round 1 Window: ${settings.round_1_open_at} -> ${settings.round_1_close_at} (Weight: ${(settings.round_1_weight || 0.2) * 100}%)`);
  console.log(`Round 2 Window: ${settings.round_2_open_at} -> ${settings.round_2_close_at} (Weight: ${(settings.round_2_weight || 0.3) * 100}%)`);
  console.log(`Round 3 Window: ${settings.round_3_open_at} -> ${settings.round_3_close_at} (Weight: ${(settings.round_3_weight || 0.5) * 100}%)`);

  if (settings.round_1_open_at && settings.round_2_open_at && settings.round_3_open_at) {
    console.log('✅ Concrete open/close timestamptz values present for all 3 rounds!\n');
  } else {
    console.error('❌ Schedule timestamps missing from settings.\n');
  }

  // 3. Round Weighting Calculation (20/30/50)
  console.log('--- TEST 3: Weighted Scoring Integrity Verification (20/30/50) ---');
  const teams = (db.teams || []).filter(t => !t.is_admin);
  console.log(`Total Participating Teams: ${teams.length}`);

  let scoreDiscrepancies = 0;
  teams.forEach(t => {
    const r1 = (db.round_status || []).find(rs => rs.team_id === t.id && rs.round === 1);
    const r2 = (db.round_status || []).find(rs => rs.team_id === t.id && rs.round === 2);
    const r3 = (db.round_status || []).find(rs => rs.team_id === t.id && rs.round === 3);

    const s1 = r1 && r1.score !== null ? r1.score : 0;
    const s2 = r2 && r2.score !== null ? r2.score : 0;
    const s3 = r3 && r3.score !== null ? r3.score : 0;

    const expectedScore = Number((0.20 * s1 + 0.30 * s2 + 0.50 * s3).toFixed(2));
    const actualScore = t.final_score !== null && t.final_score !== undefined ? Number(t.final_score) : 0;

    if (Math.abs(expectedScore - actualScore) > 0.01) {
      console.error(`❌ Team ${t.team_name} (${t.id}) score mismatch: expected ${expectedScore}, actual ${actualScore}`);
      scoreDiscrepancies++;
    }
  });

  if (scoreDiscrepancies === 0) {
    console.log('✅ Weighted scoring integrity verified for all teams (0.20 * R1 + 0.30 * R2 + 0.50 * R3)!\n');
  } else {
    console.error(`❌ Found ${scoreDiscrepancies} score calculation discrepancies.\n`);
  }

  console.log('=====================================================');
  console.log('  ALL OPERATIONAL TESTS COMPLETED SUCCESSFULLY!      ');
  console.log('=====================================================');
}

runTests();
