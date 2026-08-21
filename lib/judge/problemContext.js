import fs from 'fs';
import path from 'path';

function readDb() {
  try {
    const dbPath = path.join(process.cwd(), 'data', 'db.json');
    if (fs.existsSync(dbPath)) return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  } catch (err) {}
  return { problem_statements: [] };
}

// In-memory cache for loaded problem contexts
const problemContextCache = new Map();

/**
 * Parses structured sections (Mission, Challenge, Datasets, Evaluation) from a problem description.
 */
export function parseProblemFields(title, category, rawDescription) {
  const desc = rawDescription || '';

  // Extract Mission Brief
  let mission = '';
  const missionMatch = desc.match(/🎯\s*Mission Brief:\s*([\s\S]*?)(?=⚔️|📂|🏅|$)/i);
  if (missionMatch) {
    mission = missionMatch[1].trim();
  }

  // Extract Challenge
  let challenge = '';
  const challengeMatch = desc.match(/⚔️\s*Challenge:\s*([\s\S]*?)(?=📂|🏅|$)/i);
  if (challengeMatch) {
    challenge = challengeMatch[1].trim();
  }

  // Extract Datasets
  let datasets = '';
  const datasetsMatch = desc.match(/📂\s*Datasets:\s*([\s\S]*?)(?=🏅|$)/i);
  if (datasetsMatch) {
    datasets = datasetsMatch[1].trim();
  }

  // Extract Evaluation Metrics
  let evaluation = '';
  const evalMatch = desc.match(/🏅\s*Evaluation:\s*([\s\S]*?)$/i);
  if (evalMatch) {
    evaluation = evalMatch[1].trim();
  }

  // Parse individual metrics (split by | or comma)
  let metrics = [];
  if (evaluation) {
    metrics = evaluation
      .split(/[|]/)
      .map(m => m.trim())
      .filter(m => m.length > 0);
  } else {
    metrics = ['Accuracy', 'Scalability', 'Business Impact'];
  }

  // Infer problem task/metric type (forecasting, classification, regression, recommender, clustering, general)
  const fullTextLower = `${title} ${category} ${desc} ${evaluation}`.toLowerCase();
  let metricType = 'general';

  if (fullTextLower.includes('mape') || fullTextLower.includes('forecasting') || fullTextLower.includes('time series') || fullTextLower.includes('eta') || fullTextLower.includes('load forecasting')) {
    metricType = 'forecasting';
  } else if (fullTextLower.includes('rmse') || fullTextLower.includes('mae') || fullTextLower.includes('r2') || fullTextLower.includes('elasticity') || fullTextLower.includes('pricing') || fullTextLower.includes('valuation')) {
    metricType = 'regression';
  } else if (fullTextLower.includes('auc') || fullTextLower.includes('roc') || fullTextLower.includes('f1') || fullTextLower.includes('precision') || fullTextLower.includes('recall') || fullTextLower.includes('churn') || fullTextLower.includes('fraud') || fullTextLower.includes('default') || fullTextLower.includes('spoilage') || fullTextLower.includes('readmission')) {
    metricType = 'classification';
  } else if (fullTextLower.includes('recommend') || fullTextLower.includes('hit rate') || fullTextLower.includes('ndcg') || fullTextLower.includes('collaborative')) {
    metricType = 'recommender';
  } else if (fullTextLower.includes('cluster') || fullTextLower.includes('silhouette') || fullTextLower.includes('segmentation') || fullTextLower.includes('rfm')) {
    metricType = 'clustering';
  }

  return {
    mission: mission || desc.substring(0, 200),
    challenge: challenge || desc,
    datasets: datasets || 'Provided benchmark dataset',
    evaluation: evaluation || 'Model performance and business impact',
    metrics,
    metricType
  };
}

/**
 * Loads problem context for a given problem ID or problem title.
 * Cached in memory for high-performance repeat lookups.
 */
export function getProblemContext(problemId) {
  if (!problemId) {
    return getFallbackProblemContext();
  }

  // Check cache
  if (problemContextCache.has(problemId)) {
    return problemContextCache.get(problemId);
  }

  try {
    const db = readDb();
    const problem = (db.problem_statements || []).find(
      p => p.id === problemId || p.title === problemId || p.title.toLowerCase().includes(String(problemId).toLowerCase())
    );

    if (!problem) {
      console.warn(`[ProblemContext] Warning: Problem ID "${problemId}" not found in DB. Returning fallback context.`);
      return getFallbackProblemContext(problemId);
    }

    const parsed = parseProblemFields(problem.title, problem.category, problem.description);
    
    const problemText = `${problem.title}. Domain: ${problem.category}. Mission: ${parsed.mission}. Challenge: ${parsed.challenge}. Expected Metrics: ${parsed.metrics.join(', ')}.`;

    const context = {
      problem_id: problem.id,
      title: problem.title,
      category: problem.category,
      domain: problem.category,
      mission: parsed.mission,
      challenge: parsed.challenge,
      datasets: parsed.datasets,
      evaluation: parsed.evaluation,
      metrics: parsed.metrics,
      metricType: parsed.metricType,
      text: problemText,
      summary: `Problem: "${problem.title}". Category: ${problem.category}. Mission: ${parsed.mission}. Expected Evaluation Metrics: [${parsed.metrics.join(', ')}].`
    };

    problemContextCache.set(problemId, context);
    return context;
  } catch (err) {
    console.error(`[ProblemContext] Error loading context for ${problemId}:`, err);
    return getFallbackProblemContext(problemId);
  }
}

/**
 * Fallback context returned when a problem ID is missing or not found.
 */
export function getFallbackProblemContext(problemId = 'unknown') {
  return {
    problem_id: problemId,
    title: 'Data Analytics Challenge',
    category: 'General Analytics',
    domain: 'General Analytics',
    mission: 'Solve an enterprise data analytics challenge.',
    challenge: 'Develop a predictive analytics or machine learning solution.',
    datasets: 'Benchmark dataset',
    evaluation: 'Accuracy | Business Impact | Code Quality',
    metrics: ['Accuracy', 'Business Impact', 'Code Quality'],
    metricType: 'general',
    text: 'Data Analytics Challenge. Develop a predictive analytics or machine learning solution with business impact.',
    summary: 'Problem: Data Analytics Challenge. Category: General Analytics. Expected Metrics: Accuracy, Business Impact, Code Quality.'
  };
}

/**
 * Clears the problem context cache (useful during seed or dataset updates).
 */
export function clearProblemContextCache() {
  problemContextCache.clear();
}
