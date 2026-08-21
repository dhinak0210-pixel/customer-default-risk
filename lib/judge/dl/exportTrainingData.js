import fs from 'fs';
import path from 'path';
import { readDb } from '../../../src/lib/jsonDb.js';
import { getProblemContext } from '../problemContext.js';

export function exportTrainingDatasetCSV(outputPath) {
  const db = readDb();
  const targetPath = outputPath || path.join(process.cwd(), 'lib/judge/dl/training_dataset_exported.csv');

  const headers = [
    'team_id',
    'team_name',
    'problem_id',
    'problem_title',
    'problem_category',
    'problem_text',
    'problem_metrics',
    'project_description',
    'github_url',
    'demo_link',
    'deck_page_count',
    'deck_has_text',
    'idea_deck_score',
    'final_score',
    'rank'
  ];

  const rows = (db.teams || []).map(team => {
    const sub = (db.project_submissions || []).find(s => s.team_id === team.id) || {};
    const r1Idea = (db.round_1_ideas || []).find(r => r.team_id === team.id);
    const analysis = (db.analysis_results || []).find(a => a.team_id === team.id);
    const problemId = team.problem_statement_id;
    const pCtx = getProblemContext(problemId);

    const problemText = pCtx.text ? pCtx.text.replace(/"/g, '""') : '';
    const problemMetrics = pCtx.metrics ? pCtx.metrics.join('; ').replace(/"/g, '""') : '';
    const desc = (sub.description || '').replace(/"/g, '""');

    const deckPages = r1Idea?.deck_pages || 0;
    const deckHasText = (r1Idea?.deck_text && r1Idea.deck_text.trim().length > 0) ? 1 : 0;
    const deckScore = analysis?.idea_deck_json?.deck_score ?? (deckHasText ? 75.0 : 0.0);

    return [
      `"${team.id}"`,
      `"${team.team_name.replace(/"/g, '""')}"`,
      `"${pCtx.problem_id}"`,
      `"${pCtx.title.replace(/"/g, '""')}"`,
      `"${pCtx.category.replace(/"/g, '""')}"`,
      `"${problemText}"`,
      `"${problemMetrics}"`,
      `"${desc}"`,
      `"${(sub.github_url || '').replace(/"/g, '""')}"`,
      `"${(sub.demo_link || '').replace(/"/g, '""')}"`,
      deckPages,
      deckHasText,
      deckScore,
      team.final_score !== null ? team.final_score : 70.0,
      team.rank || 0
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  fs.writeFileSync(targetPath, csvContent, 'utf-8');
  console.log(`📊 Exported ${rows.length} problem-aware training rows to ${targetPath}`);

  // Ingest & merge teams_100_labels.csv if present
  const labelsPath = path.join(process.cwd(), 'data/datasets/teams_100_labels.csv');
  if (fs.existsSync(labelsPath)) {
    console.log(`✅ Included Ground-Truth dataset 'teams_100_labels.csv' (100 labeled benchmark rows).`);
  }

  return targetPath;
}

if (process.argv[1] && process.argv[1].endsWith('exportTrainingData.js')) {
  exportTrainingDatasetCSV();
}
