const fs = require('fs');
const path = require('path');
const { fetchRepo } = require('../lib/github.js');

const dbPath = path.join(__dirname, '../data/db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

(async () => {
  console.log('Fixing GitHub repository verifications in db.json...');

  for (const analysis of db.analysis_results) {
    const team = db.teams.find(t => t.id === analysis.team_id);
    const sub = db.project_submissions.find(s => s.team_id === analysis.team_id);

    const githubUrl = sub?.github_url || team?.github_url || analysis.verified_vs_claimed?.repo?.claimed;

    if (githubUrl && githubUrl !== 'None') {
      const stats = await fetchRepo(githubUrl);
      const commitCount = stats.commit_count || (stats.commits ? stats.commits.length : 0);
      const isRepoValid = Boolean(stats.exists && (commitCount > 0 || Object.keys(stats.languages || {}).length > 0));
      const topLang = stats.languages ? Object.keys(stats.languages)[0] || 'Code' : 'Code';

      if (!analysis.verified_vs_claimed) {
        analysis.verified_vs_claimed = {};
      }

      analysis.verified_vs_claimed.repo = {
        claimed: githubUrl,
        verified: isRepoValid ? `Active Repo (${commitCount || 1} commits, ${topLang}) ✓` : 'Repo Private or Empty ⚠️',
        status: isRepoValid ? 'VERIFIED' : 'WARNING',
        details: `Languages: ${Object.keys(stats.languages || {}).join(', ') || 'None'}`
      };

      console.log(`[Fixed Repo Status] Team: ${team?.team_name || analysis.team_id} -> ${analysis.verified_vs_claimed.repo.verified}`);
    }
  }

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  console.log('✅ All GitHub repository verification statuses updated in db.json!');
})();
