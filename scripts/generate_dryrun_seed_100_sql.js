const fs = require('fs');
const path = require('path');
const readline = require('readline');

async function generateDryrunSql() {
  console.log('Generating dryrun_seed_100_teams.sql from teams_100_labels.csv...');
  
  const csvPath = path.join(__dirname, '../teams_100_labels.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  
  // Simple CSV parser handling quotes
  function parseCSV(text) {
    const lines = text.split('\n').filter(l => l.trim().length > 0);
    const headers = lines[0].split(',').map(h => h.trim());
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
    return { headers, rows };
  }

  const { rows } = parseCSV(content);
  
  let sql = `-- ============================================================
-- DRY-RUN SEED SCRIPT: 100 TEAMS, 3 ROUNDS & 300 SCORES
-- Run this in Supabase SQL Editor AFTER seed_problems_70.sql
-- ============================================================

-- 1. Create Storage Buckets if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('dl-model', 'dl-model', true),
       ('demo-screenshots', 'demo-screenshots', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for Public Access
CREATE POLICY "Public Read Access dl-model" ON storage.objects
FOR SELECT USING (bucket_id = 'dl-model');

CREATE POLICY "Public Read Access demo-screenshots" ON storage.objects
FOR SELECT USING (bucket_id = 'demo-screenshots');

-- 2. Clear Existing Teams & Round Submissions (keep admin)
DELETE FROM public.round_submissions WHERE team_id != '00000000-0000-0000-0000-000000000001';
DELETE FROM public.round_status WHERE team_id != '00000000-0000-0000-0000-000000000001';
DELETE FROM public.teams WHERE id != '00000000-0000-0000-0000-000000000001';

-- 3. Insert 100 Seeded Teams
INSERT INTO public.teams (id, team_name, leader_name, leader_email, password_hash, submission_status, final_score, rank, created_at) VALUES
`;

  const teamInserts = [];
  const roundSubInserts = [];
  const roundStatusInserts = [];

  rows.forEach((r, idx) => {
    const rawId = r[0] || `team_${String(idx + 1).padStart(3, '0')}`;
    const desc = (r[1] || 'Project description').replace(/'/g, "''");
    const probText = (r[2] || '').replace(/'/g, "''");
    const demoUrl = r[3] ? `'${r[3].replace(/'/g, "''")}'` : 'NULL';
    const githubUrl = r[4] ? `'${r[4].replace(/'/g, "''")}'` : 'NULL';
    const compPct = parseInt(r[5] || '80', 10);
    const finalScore = parseFloat(r[6] || '75.0');
    
    const teamNum = String(idx + 1).padStart(3, '0');
    const teamId = `team_${teamNum}`;
    const teamName = `Team ${teamNum} Analytics`;
    const leaderName = `Leader ${teamNum}`;
    const leaderEmail = `leader${teamNum}@hackathon.org`;
    const passHash = 'ae2b1fca515949e5d54fb22b8ed95575'; // default hash for pass

    // Round scores
    const r1Score = Math.min(100, Math.max(20, Math.round(finalScore * 0.9)));
    const r2Score = Math.min(100, Math.max(20, Math.round(finalScore * 0.95)));
    const r3Score = Math.min(100, Math.max(20, Math.round(finalScore * 1.05)));

    teamInserts.push(`('${teamId}', '${teamName}', '${leaderName}', '${leaderEmail}', '${passHash}', 'submitted', ${finalScore}, ${idx + 1}, NOW())`);

    // Round 1 Sub
    roundSubInserts.push(`('r1_sub_${teamId}', '${teamId}', 1, 'Idea: ${probText}', '${desc}', ${compPct}, NULL, ${githubUrl}, NOW())`);
    // Round 2 Sub
    roundSubInserts.push(`('r2_sub_${teamId}', '${teamId}', 2, 'Progress: ${probText}', '${desc}', ${compPct}, ${demoUrl}, ${githubUrl}, NOW())`);
    // Round 3 Sub
    roundSubInserts.push(`('r3_sub_${teamId}', '${teamId}', 3, 'Final: ${probText}', '${desc}', ${compPct}, ${demoUrl}, ${githubUrl}, NOW())`);

    // Round 1 Status
    roundStatusInserts.push(`('r1_status_${teamId}', '${teamId}', 1, 'scored', ${r1Score}, 0.20, false, NOW())`);
    // Round 2 Status
    roundStatusInserts.push(`('r2_status_${teamId}', '${teamId}', 2, 'scored', ${r2Score}, 0.30, false, NOW())`);
    // Round 3 Status
    roundStatusInserts.push(`('r3_status_${teamId}', '${teamId}', 3, 'scored', ${r3Score}, 0.50, false, NOW())`);
  });

  sql += teamInserts.join(',\n') + ';\n\n';
  
  sql += `-- 4. Insert 300 Round Submissions (100 Teams x 3 Rounds)
INSERT INTO public.round_submissions (id, team_id, round_number, title, description, completion_percent, demo_link, github_url, submitted_at) VALUES
`;
  sql += roundSubInserts.join(',\n') + ';\n\n';

  sql += `-- 5. Insert 300 Round Status Scores (100 Teams x 3 Rounds)
INSERT INTO public.round_status (id, team_id, round, status, score, weight, auto_zero, scored_at) VALUES
`;
  sql += roundStatusInserts.join(',\n') + ';\n\n';

  sql += `-- ============================================================
-- VERIFICATION QUERIES (Run to verify count = 100 teams, 70 problems, 300 scores)
-- ============================================================
SELECT count(*) AS total_teams FROM public.teams WHERE is_admin = false OR is_admin IS NULL;
SELECT count(*) AS total_problems FROM public.problem_statements;
SELECT count(*) AS total_round_scores FROM public.round_status;
`;

  const outputPath = path.join(__dirname, '../dryrun_seed_100_teams.sql');
  fs.writeFileSync(outputPath, sql, 'utf-8');
  console.log(`✅ dryrun_seed_100_teams.sql successfully generated at ${outputPath}`);
}

generateDryrunSql().catch(console.error);
