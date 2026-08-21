import fs from 'fs';
import path from 'path';

function readDb() {
  try {
    const dbPath = path.join(process.cwd(), 'data', 'db.json');
    if (fs.existsSync(dbPath)) return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  } catch (err) {}
  return { teams: [], project_submissions: [], problem_statements: [], analysis_results: [] };
}

function writeDb(data) {
  try {
    const dbPath = path.join(process.cwd(), 'data', 'db.json');
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {}
}
import { fetchRepo } from '../github.js';
import { evaluateEngineers } from './engineers.js';
import { openAndTest } from './demoTester.js';
import { getProblemContext } from './problemContext.js';
import { 
  calculateProblemMatch, 
  calculateDescriptionQuality, 
  scorePresentationPhotos, 
  detectAnomalies 
} from './ml.js';
import { getFinalScore } from './dl/rankModel.js';

export async function evaluateTeam(teamId) {
  console.log(`\n============================================================`);
  console.log(`[Judge Orchestrator] Starting Problem-Aware evaluation for Team ID: ${teamId}`);
  console.log(`============================================================\n`);

  const db = readDb();
  const team = db.teams.find(t => t.id === teamId);

  if (!team) {
    throw new Error(`Team not found with ID: ${teamId}`);
  }

  const submission = db.project_submissions.find(s => s.team_id === teamId);
  if (!submission) {
    throw new Error(`No project submission found for team "${team.team_name}" (${teamId}).`);
  }

  const problemId = team.problem_statement_id || (db.problem_statements[0] ? db.problem_statements[0].id : 'ps_1');
  const problemContext = getProblemContext(problemId);

  const problemTitle = problemContext.title;
  const problemDesc = problemContext.challenge;

  // Step 1 — GitHub Module Inspection
  console.log('[Step 1/5] Fetching GitHub Repository Telemetry...');
  const githubStats = await fetchRepo(submission.github_url);

  // Step 2 — Senior Engineer Persona Agents (Problem-Aware)
  console.log(`[Step 2/5] Running 4 MNC Persona Agents (Problem: "${problemTitle}", Task: ${problemContext.metricType})...`);
  const engineerResult = await evaluateEngineers({
    projectDescription: submission.description,
    readmeContent: githubStats.readme_content,
    languages: githubStats.languages,
    problemTitle,
    problemDesc,
    githubStats,
    problemContext
  });

  // Step 3 — Live Demo Functional Tester
  console.log('[Step 3/5] Running Playwright Live Demo Functional Tester...');
  const demoResult = await openAndTest(submission.demo_link, problemTitle, problemDesc);

  // Step 4 — ML & Problem-Solution Match Scoring Engine
  console.log('[Step 4/5] Computing ML Embedding Match with Problem Context & Metric Bonus...');
  const [matchRes, descQualityScore, photoRes] = await Promise.all([
    calculateProblemMatch(problemTitle, problemDesc, submission.description, problemContext),
    calculateDescriptionQuality(submission.description),
    scorePresentationPhotos(submission.photos || [])
  ]);

  const mlQualityScore = Math.round(
    (engineerResult.scores.ml_architect + engineerResult.scores.data_quality) / 2
  );

  // Step 5 — Weighted Blend Synthesis
  // Weights: Match (30%), ML Quality (25%), Demo (15%), Business Impact (10%), Code Quality (10%), Photos (5%), Desc Quality (5%)
  const rawWeightedScore =
    ((matchRes?.score || 0) * 0.30) +
    (mlQualityScore * 0.25) +
    ((demoResult?.score || 0) * 0.15) +
    ((engineerResult?.scores?.business_impact || 0) * 0.10) +
    ((engineerResult?.scores?.code_review || 0) * 0.10) +
    ((photoRes?.score || 0) * 0.05) +
    (descQualityScore * 0.05);

  const weightedFinalScore = Math.round(rawWeightedScore);
  let finalScore = weightedFinalScore;

  // Deduct 10 pts if demo completely unreachable
  if (!demoResult.demo_loads) {
    finalScore = Math.max(0, finalScore - 10);
  }

  // DL Neural Ranking Model Blending (if active)
  let scoreBlendRes = { finalScore, scoreSource: 'weighted', dlScore: null, weightedScore: finalScore };
  try {
    scoreBlendRes = await getFinalScore(submission, problemContext, finalScore);
    finalScore = scoreBlendRes.finalScore;
  } catch (dlErr) {
    console.error('⚠️ [Judge Orchestrator] Neural ranker blend failed, defaulting to weighted score:', dlErr.message);
  }

  const allScores = db.teams.filter(t => t.final_score !== null).map(t => t.final_score);
  const anomalies = await detectAnomalies(team, githubStats, demoResult, matchRes.score, submission.submitted_at, allScores, problemContext);

  const agentScoresJson = {
    "Problem–Solution Match": matchRes.score,
    "ML & Analysis Quality": mlQualityScore,
    "Live Demo Functionality": demoResult.score,
    "Business Impact": engineerResult.scores.business_impact,
    "Code & Repo Quality": engineerResult.scores.code_review,
    "Presentation / Photos": photoRes.score,
    "Description Quality": descQualityScore,
    "score_source": scoreBlendRes.scoreSource,
    "dl_score": scoreBlendRes.dlScore,
    "weighted_score": scoreBlendRes.weightedScore,
    "problem_title": problemContext.title,
    "problem_category": problemContext.category,
    "problem_metrics": problemContext.metrics
  };

  const engineerFeedbackJson = {
    "Data Quality Reviewer (Google Sr. Data Eng)": engineerResult.feedbacks["Google Senior Data Engineer"],
    "ML Model Architect (Amazon Lead ML Eng)": engineerResult.feedbacks["Amazon Lead ML Engineer"],
    "Business Impact Analyst (Netflix Sr. Analyst)": engineerResult.feedbacks["Netflix Senior Data Analyst"],
    "Code & Repo Reviewer (Microsoft Staff Eng)": engineerResult.feedbacks["Microsoft Staff Engineer"],
    "Live Demo Tester": {
      score: demoResult.score,
      feedback: demoResult.demo_loads 
        ? `[Live Demo Tester]: Application loaded in ${demoResult.load_time_seconds}s. Page Title: "${demoResult.page_title}". Feature checklist verified.`
        : `[Live Demo Tester]: Page load failed. ${demoResult.error_reason}`,
      recommendations: demoResult.demo_loads ? ['Keep demo server online during judging.'] : ['Deploy live demo to a public host (Vercel, Netlify).']
    }
  };

  // Upsert into analysis_results table with problem fields (PROMPT 5)
  const existingIdx = db.analysis_results.findIndex(a => a.team_id === teamId);
  const analysisRecord = {
    id: existingIdx >= 0 ? db.analysis_results[existingIdx].id : `ans_${Math.random().toString(36).substring(2, 9)}`,
    team_id: teamId,
    problem_title: problemContext.title,
    problem_category: problemContext.category,
    problem_metrics: problemContext.metrics,
    agent_scores_json: agentScoresJson,
    engineer_feedback_json: engineerFeedbackJson,
    demo_checklist_json: demoResult.feature_checklist_json,
    demo_screenshots: demoResult.screenshot_urls,
    demo_load_time: demoResult.load_time_seconds,
    anomaly_flags: anomalies,
    final_score: finalScore,
    rank: null,
    analyzed_at: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    db.analysis_results[existingIdx] = analysisRecord;
  } else {
    db.analysis_results.push(analysisRecord);
  }

  // Update team status and score
  team.final_score = finalScore;
  team.submission_status = 'evaluated';

  writeDb(db);
  recalculateRanks();

  console.log(`[Judge Orchestrator] Problem-Aware Evaluation complete! Final Score: ${finalScore}/100`);

  return {
    success: true,
    team_id: teamId,
    team_name: team.team_name,
    problem_context: problemContext,
    final_score: finalScore,
    agent_scores: agentScoresJson,
    engineer_feedback: engineerFeedbackJson,
    demo_test: demoResult,
    anomaly_flags: anomalies,
    analyzed_at: analysisRecord.analyzed_at
  };
}

export function recalculateRanks() {
  const db = readDb();
  const evaluated = db.teams
    .filter(t => t.submission_status === 'evaluated' && t.final_score !== null)
    .sort((a, b) => (b.final_score || 0) - (a.final_score || 0));

  evaluated.forEach((team, index) => {
    const rank = index + 1;
    team.rank = rank;
    const analysis = db.analysis_results.find(a => a.team_id === team.id);
    if (analysis) {
      analysis.rank = rank;
    }
  });

  writeDb(db);
  return evaluated;
}
