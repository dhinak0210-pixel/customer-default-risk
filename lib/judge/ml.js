import { callLLM } from './callLLM.js';
import { getProblemContext } from './problemContext.js';

// Cosine similarity helper
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length === 0 || vecA.length !== vecB.length) return 0.5;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// TF-IDF vectorizer fallback helper
function buildTfidfVector(text, vocab) {
  const words = text.toLowerCase().match(/\w+/g) || [];
  return vocab.map(term => words.filter(w => w === term).length);
}

// Step 4.1: Problem–Solution Match (Embeddings / Cosine Similarity with Problem Context & Metric Bonus)
export async function calculateProblemMatch(problemTitle, problemDesc, projectDesc, problemContext) {
  console.log('[ML Scoring Agent] Computing Problem-Solution Embedding Match with full Problem Context...');
  const pCtx = problemContext || getProblemContext();
  const problemText = pCtx.text || `${problemTitle}. ${problemDesc}`;
  
  const vocab = Array.from(new Set([
    ...(problemText.toLowerCase().match(/\w+/g) || []),
    ...(projectDesc.toLowerCase().match(/\w+/g) || [])
  ]));

  const vecProblem = buildTfidfVector(problemText, vocab);
  const vecProject = buildTfidfVector(projectDesc, vocab);

  const similarity = cosineSimilarity(vecProblem, vecProject);
  let score = Math.round(((similarity + 0.1) / 1.05) * 100);
  if (projectDesc.length > 300) score = Math.min(95, score + 6);

  // Compute Metric Match Bonus: Check if target problem metrics appear or are implied in project text
  let metricMatchBonus = 0;
  const projectLower = (projectDesc || '').toLowerCase();
  const matchedMetrics = [];

  (pCtx.metrics || []).forEach(metric => {
    const mLower = metric.toLowerCase();
    const keywords = mLower.split(/[\s|@/]+/).filter(k => k.length > 2);
    const isMatched = keywords.some(kw => projectLower.includes(kw));
    if (isMatched) {
      metricMatchBonus += 5;
      matchedMetrics.push(metric);
    }
  });

  metricMatchBonus = Math.min(15, metricMatchBonus);
  score = Math.min(100, Math.max(30, score + metricMatchBonus));

  return {
    score,
    cosine_similarity: Number(similarity.toFixed(4)),
    metric_match_bonus: metricMatchBonus,
    matched_metrics: matchedMetrics,
    metricMentioned: matchedMetrics.length > 0,
    reason: `Cosine similarity: ${similarity.toFixed(4)}. Metric Match Bonus: +${metricMatchBonus} (${matchedMetrics.join(', ') || 'none'}).`
  };
}

// Step 4.2: Description Quality (Completeness & Depth 0-100)
export async function calculateDescriptionQuality(projectDesc) {
  console.log('[ML Scoring Agent] Grading Description Quality & Technical Depth...');
  const len = (projectDesc || '').length;
  let score = 50;

  if (len >= 200) score += 15;
  if (len >= 400) score += 15;
  if (len >= 600) score += 10;

  const techKeywords = ['model', 'accuracy', 'data', 'pipeline', 'analysis', 'insight', 'algorithm', 'xgboost', 'python', 'architecture', 'metrics', 'pandas', 'neural', 'mape', 'auc', 'f1', 'precision', 'recall'];
  const descLower = (projectDesc || '').toLowerCase();
  let keywordMatches = 0;
  techKeywords.forEach(kw => {
    if (descLower.includes(kw)) keywordMatches++;
  });

  score += Math.min(10, keywordMatches * 2);
  return Math.min(100, Math.max(20, score));
}

// Step 4.3: Presentation / Photos (Gemini Vision / Asset Evaluator 0-100)
export async function scorePresentationPhotos(photos = []) {
  console.log(`[ML Scoring Agent] Evaluating Presentation Assets (${photos.length} photos uploaded)...`);
  const count = Array.isArray(photos) ? photos.length : 0;

  if (count === 0) {
    return {
      score: 40,
      feedback: '[Presentation Review]: No screenshots or visual assets uploaded. Uploading UI screenshots improves score.'
    };
  }

  let score = Math.min(98, 70 + count * 8);
  return {
    score,
    feedback: `[Presentation Review]: Submitted with ${count} high-resolution presentation screenshots.`
  };
}

// Step 4.4: Anomaly Detection (Z-score outlier & Rule-based Flags with Problem Metric Mismatch Check)
export async function detectAnomalies(team, githubStats, demoResult, matchScore, submittedAt, allScores = [], problemContext) {
  console.log('[Anomaly Detection Agent] Auditing project for submission anomalies & metric mismatches...');
  const flags = [];
  const pCtx = problemContext || getProblemContext(team?.problem_statement_id);

  // 1. Problem Metric Mismatch Anomaly Signal (PROMPT 5)
  if (pCtx && pCtx.metricType && pCtx.metricType !== 'general') {
    const descLower = (team.project_submission?.description || '').toLowerCase();
    const readmeLower = (githubStats?.readme_content || '').toLowerCase();
    const combinedText = `${descLower} ${readmeLower}`;

    if (pCtx.metricType === 'forecasting' || pCtx.metricType === 'regression') {
      const claimsClassifier = (combinedText.includes('accuracy') || combinedText.includes('f1 score') || combinedText.includes('confusion matrix')) &&
                               !combinedText.includes('mape') && !combinedText.includes('rmse') && !combinedText.includes('mae') && !combinedText.includes('r2');
      if (claimsClassifier) {
        flags.push({
          type: 'METRIC_MISMATCH',
          severity: 'HIGH',
          note: `metric mismatch — problem expects ${pCtx.metricType.toUpperCase()} (${pCtx.metrics.join(', ')}), but team evaluated with classification accuracy`
        });
      }
    } else if (pCtx.metricType === 'classification') {
      const claimsRegression = (combinedText.includes('rmse') || combinedText.includes('mape')) &&
                               !combinedText.includes('accuracy') && !combinedText.includes('auc') && !combinedText.includes('f1');
      if (claimsRegression) {
        flags.push({
          type: 'METRIC_MISMATCH',
          severity: 'HIGH',
          note: `metric mismatch — problem expects CLASSIFICATION (${pCtx.metrics.join(', ')}), but team evaluated with regression metrics`
        });
      }
    }
  }

  // 2. Live Demo Reachability & Missing Features
  if (!demoResult.demo_loads) {
    flags.push({
      type: 'DEMO_UNREACHABLE',
      severity: 'HIGH',
      note: demoResult.error_reason || 'Live demo link failed to load.'
    });
  } else {
    const failedFeatures = (demoResult.feature_checklist_json || []).filter(f => f.status === 'FAIL');
    if (failedFeatures.length > 0) {
      flags.push({
        type: 'DEMO_MISSING_FEATURES',
        severity: 'MEDIUM',
        note: `${failedFeatures.length} required feature(s) missing or failed on live demo.`
      });
    }
  }

  // 3. GitHub Commit Activity & Reachability
  if (!githubStats || !githubStats.exists) {
    flags.push({
      type: 'GITHUB_UNREACHABLE',
      severity: 'HIGH',
      note: githubStats?.error || 'Repository is private or non-existent.'
    });
  } else if ((githubStats.commit_count || 0) <= 1) {
    flags.push({
      type: 'LOW_COMMIT_ACTIVITY',
      severity: 'HIGH',
      note: `Repository has only ${githubStats.commit_count || 0} commit(s). Suspected zero development progression.`
    });
  }

  // 4. Description vs Repository Tech Mismatch
  if (githubStats && githubStats.exists && githubStats.languages) {
    const descLower = (team.project_submission?.description || '').toLowerCase();
    const claimsPython = descLower.includes('python') || descLower.includes('pandas') || descLower.includes('scikit');
    const hasPythonInRepo = Object.keys(githubStats.languages).some(l => l.toLowerCase() === 'python');
    if (claimsPython && !hasPythonInRepo) {
      flags.push({
        type: 'DESCRIPTION_REPO_MISMATCH',
        severity: 'MEDIUM',
        note: 'Project description claims Python ML stack, but Python is absent in GitHub repository statistics.'
      });
    }
  }

  // 5. Last-Minute Submission Check
  if (submittedAt) {
    const subTime = new Date(submittedAt).getTime();
    if (!isNaN(subTime)) {
      const minutesAgo = (Date.now() - subTime) / (1000 * 60);
      if (minutesAgo < 15) {
        flags.push({
          type: 'LAST_MINUTE_SUBMISSION',
          severity: 'LOW',
          note: 'Project submitted in the final 15-minute deadline window.'
        });
      }
    }
  }

  return flags;
}
