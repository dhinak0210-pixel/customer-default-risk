const fs = require('fs');
const path = require('path');

function parseCSV(text) {
  const lines = text.split('\n').filter(l => l.trim().length > 0);
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    let row = [];
    let inQuotes = false;
    let currentVal = '';
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        row.push(currentVal.trim());
        currentVal = '';
      } else {
        currentVal += char;
      }
    }
    row.push(currentVal.trim());
    if (row.length >= 7) {
      rows.push(row);
    }
  }
  return rows;
}

function syncDbJson() {
  console.log('Syncing data/db.json with 100 seeded teams and 70 problem statements...');
  const dbPath = path.join(__dirname, '../data/db.json');
  let db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

  const csvPath = path.join(__dirname, '../teams_100_labels.csv');
  const csvText = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(csvText);

  // Keep admin user
  const admin = (db.teams || []).find(t => t.is_admin || t.leader_email === 'dhina7250@gmail.com') || {
    id: 'team_admin_root',
    team_name: 'Hackathon Admin',
    leader_name: 'Platform Administrator',
    leader_email: 'dhina7250@gmail.com',
    password_hash: 'c8715894101e40ebad8d6fa7c617b7be',
    is_admin: true,
    created_at: new Date().toISOString()
  };

  const newTeams = [admin];
  const roundSubmissions = [];
  const roundStatus = [];
  const analysisResults = [];

  const problems = db.problem_statements || [];

  rows.forEach((r, idx) => {
    const teamNum = String(idx + 1).padStart(3, '0');
    const teamId = `team_${teamNum}`;
    const desc = r[1] || 'Project description';
    const probText = r[2] || '';
    const demoUrl = r[3] || null;
    const githubUrl = r[4] || null;
    const compPct = parseInt(r[5] || '80', 10);
    const finalScore = parseFloat(r[6] || '75.0');
    
    // Assign matching problem statement if available
    const matchedProblem = problems.find(p => p.title.toLowerCase().includes(probText.toLowerCase())) || problems[idx % problems.length];

    const r1Score = Math.min(100, Math.max(20, Math.round(finalScore * 0.9)));
    const r2Score = Math.min(100, Math.max(20, Math.round(finalScore * 0.95)));
    const r3Score = Math.min(100, Math.max(20, Math.round(finalScore * 1.05)));

    const team = {
      id: teamId,
      team_name: `Team ${teamNum} Analytics`,
      leader_name: `Leader ${teamNum}`,
      leader_email: `leader${teamNum}@hackathon.org`,
      password_hash: 'ae2b1fca515949e5d54fb22b8ed95575',
      problem_statement_id: matchedProblem ? matchedProblem.id : `ps_${(idx % 70) + 1}`,
      submission_status: 'submitted',
      final_score: finalScore,
      rank: idx + 1,
      voided: false,
      created_at: new Date().toISOString()
    };

    newTeams.push(team);

    // Submissions
    roundSubmissions.push({
      id: `r1_sub_${teamId}`,
      team_id: teamId,
      round_number: 1,
      title: `Idea: ${probText}`,
      description: desc,
      completion_percent: compPct,
      submitted_at: new Date().toISOString()
    });

    roundSubmissions.push({
      id: `r2_sub_${teamId}`,
      team_id: teamId,
      round_number: 2,
      title: `Progress: ${probText}`,
      description: desc,
      completion_percent: compPct,
      demo_link: demoUrl,
      github_url: githubUrl,
      submitted_at: new Date().toISOString()
    });

    roundSubmissions.push({
      id: `r3_sub_${teamId}`,
      team_id: teamId,
      round_number: 3,
      title: `Final: ${probText}`,
      description: desc,
      completion_percent: compPct,
      demo_link: demoUrl,
      github_url: githubUrl,
      submitted_at: new Date().toISOString()
    });

    // Round Status
    roundStatus.push({
      id: `r1_status_${teamId}`,
      team_id: teamId,
      round: 1,
      status: 'scored',
      score: r1Score,
      weight: 0.20,
      auto_zero: false,
      scored_at: new Date().toISOString()
    });

    roundStatus.push({
      id: `r2_status_${teamId}`,
      team_id: teamId,
      round: 2,
      status: 'scored',
      score: r2Score,
      weight: 0.30,
      auto_zero: false,
      scored_at: new Date().toISOString()
    });

    roundStatus.push({
      id: `r3_status_${teamId}`,
      team_id: teamId,
      round: 3,
      status: 'scored',
      score: r3Score,
      weight: 0.50,
      auto_zero: false,
      scored_at: new Date().toISOString()
    });

    // Analysis Result
    analysisResults.push({
      id: `ans_${teamId}`,
      team_id: teamId,
      problem_title: matchedProblem ? matchedProblem.title : probText,
      problem_category: matchedProblem ? matchedProblem.category : 'Data Analytics',
      problem_metrics: ['Accuracy', 'Business Impact'],
      agent_scores_json: {
        "Problem–Solution Match": Math.round(finalScore * 0.95),
        "ML & Analysis Quality": Math.round(finalScore * 0.98),
        "Live Demo Functionality": demoUrl ? 85 : 0,
        "score_source": "blend",
        "dl_score": finalScore,
        "weighted_score": finalScore
      },
      engineer_feedback_json: {
        "Google Sr. Data Eng": "Solid ETL pipeline structure and data cleaning methodology.",
        "Amazon Lead ML Eng": "Appropriate model choice with good cross-validation approach."
      },
      final_score: finalScore,
      rank: idx + 1,
      analyzed_at: new Date().toISOString()
    });
  });

  db.teams = newTeams;
  db.round_submissions = roundSubmissions;
  db.round_status = roundStatus;
  db.analysis_results = analysisResults;

  if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };
  db.settings.round_1_open = true;
  db.settings.round_2_open = true;
  db.settings.round_3_open = true;

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
  console.log(`✅ data/db.json synced successfully! Total Teams: ${newTeams.length}, Round Statuses: ${roundStatus.length}`);
}

syncDbJson();
