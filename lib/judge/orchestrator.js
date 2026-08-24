import { readDb, writeDb } from '../../src/lib/jsonDb.ts';
import { fetchRepo } from '../github.js';
import { getProblemContext } from './problemContext.js';
import { safeRunAgent } from '../agents/framework.js';
import { dataQualityAgent } from '../agents/dataQuality.js';
import { mlArchitectAgent } from '../agents/mlArchitect.js';
import { businessImpactAgent } from '../agents/businessImpact.js';
import { codeReviewerAgent } from '../agents/codeReviewer.js';
import { demoTesterAgent } from '../agents/demoTester.js';
import { matchScorerAgent } from '../agents/matchScorer.js';
import { descriptionScorerAgent } from '../agents/descriptionScorer.js';
import { photoScorerAgent } from '../agents/photoScorer.js';
import { anomalyDetectorAgent } from '../agents/anomalyDetector.js';
import { dlRankerAgent } from '../agents/dlRanker.js';
import { ideaProtectionAgent } from '../agents/ideaProtection.js';
import { runConcurrently } from './concurrency.js';
import { recalculateRanks } from './judge.js';
import { loadRankModel, isDlActive } from './dl/rankModel.js';
import { callLLM } from './callLLM.js';

/**
 * Runs 6-Phase Multi-Agent DAG evaluation pipeline for a team.
 */
export async function runEvaluation(teamId, options = {}) {
  const runId = options.runId || `run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const startTime = Date.now();

  console.log(`\n============================================================`);
  console.log(`🚀 [DAG Orchestrator] Executing 6-Phase Evaluation Run: ${runId} | Team: ${teamId}`);
  console.log(`============================================================\n`);

  const db = readDb();
  const team = db.teams.find(t => t.id === teamId);
  if (!team) {
    throw new Error(`Team not found with ID: ${teamId}`);
  }

  const submission = db.project_submissions.find(s => s.team_id === teamId) || {
    team_id: teamId,
    github_url: team.github_url || 'https://github.com/sample/repo',
    demo_link: team.demo_link || '',
    description: team.description || 'Project Submission'
  };

  const problemId = team.problem_statement_id || (db.problem_statements[0] ? db.problem_statements[0].id : 'ps_1');
  const problemContext = getProblemContext(problemId);

  await loadRankModel();

  const runLog = [];

  const updateRunState = (status, currentPhase, logItems = []) => {
    const currentDb = readDb();
    const existingIdx = currentDb.analysis_results.findIndex(a => a.team_id === teamId);
    
    const partialRecord = {
      id: existingIdx >= 0 ? currentDb.analysis_results[existingIdx].id : `ans_${Math.random().toString(36).substring(2, 9)}`,
      team_id: teamId,
      run_id: runId,
      run_status: status,
      current_phase: currentPhase,
      run_log: logItems.length > 0 ? logItems : runLog,
      problem_title: problemContext.title,
      problem_category: problemContext.category,
      problem_metrics: problemContext.metrics,
      final_score: existingIdx >= 0 ? currentDb.analysis_results[existingIdx].final_score : null,
      updated_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      currentDb.analysis_results[existingIdx] = { ...currentDb.analysis_results[existingIdx], ...partialRecord };
    } else {
      currentDb.analysis_results.push(partialRecord);
    }
    writeDb(currentDb);
  };

  // -------------------------------------------------------------
  // PHASE A: Fast Telemetry (GitHub API & Link Validation)
  // -------------------------------------------------------------
  updateRunState('running', 'Phase A (GitHub Telemetry & Link Check)');
  console.log(`[Phase A] Fetching GitHub Telemetry & Validating Links for "${problemContext.title}"...`);
  
  let githubStats = null;
  try {
    githubStats = await fetchRepo(submission.github_url);
  } catch (err) {
    console.warn('[Phase A] GitHub fetch warning:', err.message);
    githubStats = { exists: false, commits: [], languages: {}, readme: '' };
  }

  const ctx = {
    team,
    submission,
    problem: problemContext,
    problemContext,
    problemTitle: problemContext.title,
    problemDesc: problemContext.challenge,
    githubStats,
    allTeamScores: db.teams.filter(t => t.final_score !== null).map(t => t.final_score)
  };

  const codeReviewRes = await safeRunAgent(codeReviewerAgent, ctx);
  runLog.push({ agent: codeReviewerAgent.name, ...(codeReviewRes?.meta || {}), score: codeReviewRes?.score || 0, durationMs: codeReviewRes?.meta?.durationMs || 0 });

  const anomalyRes = await safeRunAgent(anomalyDetectorAgent, ctx);
  runLog.push({ agent: anomalyDetectorAgent.name, ...(anomalyRes?.meta || {}), score: anomalyRes?.score || 0, durationMs: anomalyRes?.meta?.durationMs || 0 });
  ctx.anomalyFlags = anomalyRes?.meta?.anomaly_flags || [];

  // -------------------------------------------------------------
  // PHASE B: LLM Text & Problem Match Agents
  // -------------------------------------------------------------
  updateRunState('running', 'Phase B (LLM Text & Metric Analysis)');
  console.log('[Phase B] Running 5 Persona LLM Agents concurrently...');

  const phaseBTasks = [
    () => safeRunAgent(dataQualityAgent, ctx),
    () => safeRunAgent(mlArchitectAgent, ctx),
    () => safeRunAgent(businessImpactAgent, ctx),
    () => safeRunAgent(matchScorerAgent, ctx),
    () => safeRunAgent(descriptionScorerAgent, ctx)
  ];

  const [dataQualityRes, mlArchitectRes, businessImpactRes, matchScoreRes, descScoreRes] = await runConcurrently(phaseBTasks, 3);

  runLog.push({ agent: dataQualityAgent.name, ...(dataQualityRes?.meta || {}), score: dataQualityRes?.score || 0, durationMs: dataQualityRes?.meta?.durationMs || 0 });
  runLog.push({ agent: mlArchitectAgent.name, ...(mlArchitectRes?.meta || {}), score: mlArchitectRes?.score || 0, durationMs: mlArchitectRes?.meta?.durationMs || 0 });
  runLog.push({ agent: businessImpactAgent.name, ...(businessImpactRes?.meta || {}), score: businessImpactRes?.score || 0, durationMs: businessImpactRes?.meta?.durationMs || 0 });
  runLog.push({ agent: matchScorerAgent.name, ...(matchScoreRes?.meta || {}), score: matchScoreRes?.score || 0, durationMs: matchScoreRes?.meta?.durationMs || 0 });
  runLog.push({ agent: descriptionScorerAgent.name, ...(descScoreRes?.meta || {}), score: descScoreRes?.score || 0, durationMs: descScoreRes?.meta?.durationMs || 0 });

  ctx.matchScore = matchScoreRes?.score || 0;

  // -------------------------------------------------------------
  // PHASE C & D: Live Browser Demo QA & Vision Partials
  // -------------------------------------------------------------
  updateRunState('running', 'Phase C & D (Live Browser QA & Visuals)');
  console.log('[Phase C & D] Testing Live Demo URL & Visual PARTIAL photos...');

  const [demoRes, photoRes] = await Promise.all([
    safeRunAgent(demoTesterAgent, ctx),
    safeRunAgent(photoScorerAgent, ctx)
  ]);

  runLog.push({ agent: demoTesterAgent.name, ...(demoRes?.meta || {}), score: demoRes?.score || 0, durationMs: demoRes?.meta?.durationMs || 0 });
  runLog.push({ agent: photoScorerAgent.name, ...(photoRes?.meta || {}), score: photoRes?.score || 0, durationMs: photoRes?.meta?.durationMs || 0 });

  ctx.demoResult = demoRes?.raw || { demo_loads: false };

  // -------------------------------------------------------------
  // PHASE E: Idea Protection & Originality Agent
  // -------------------------------------------------------------
  updateRunState('running', 'Phase E (Idea Protection & Plagiarism Safeguard)');
  console.log('[Phase E] Running Idea Protection & Plagiarism Safeguard Agent...');

  const ideaProtectionRes = await safeRunAgent(ideaProtectionAgent, ctx);
  runLog.push({ agent: ideaProtectionAgent.name, ...(ideaProtectionRes?.meta || {}), score: ideaProtectionRes?.score || 0, durationMs: ideaProtectionRes?.meta?.durationMs || 0 });

  // Optional DL Ranker
  if (isDlActive()) {
    const dlScoreRes = await safeRunAgent(dlRankerAgent, ctx);
    runLog.push({ agent: dlRankerAgent.name, ...(dlScoreRes?.meta || {}), score: dlScoreRes?.score || 0, durationMs: dlScoreRes?.meta?.durationMs || 0 });
  }

  // -------------------------------------------------------------
  // PHASE F: Final Scorecard Synthesis & LLM Justification
  // -------------------------------------------------------------
  updateRunState('running', 'Phase F (Final Scorecard Synthesis)');
  console.log('[Phase F] Synthesizing Final Scorecard & LLM Justification...');

  const mlQualityScore = Math.round(((mlArchitectRes?.score || 0) + (dataQualityRes?.score || 0)) / 2);

  const rawWeightedR3 =
    ((matchScoreRes?.score || 0) * 0.35) +
    (mlQualityScore * 0.25) +
    ((businessImpactRes?.score || 0) * 0.15) +
    ((codeReviewRes?.score || 0) * 0.10) +
    ((photoRes?.score || 0) * 0.05) +
    ((descScoreRes?.score || 0) * 0.05) +
    ((ideaProtectionRes?.score || 0) * 0.05);

  let r3Score = Math.round(rawWeightedR3);

  // Bonus for working live demo
  let demoBonus = 0;
  if (demoRes?.meta?.demo_loads && (demoRes?.score || 0) > 70) {
    demoBonus = 5;
    r3Score = Math.min(100, r3Score + demoBonus);
  }

  // Calculate Round 1 & Round 2 scores from database records
  const r1Record = (db.round_1_ideas || []).find(r => r.team_id === teamId);
  const r2Record = (db.round_2_progress || []).find(r => r.team_id === teamId);

  let r1Base = r1Record ? Math.min(100, Math.max(40, 50 + Math.floor((r1Record.problem_understanding || '').length / 20) + Math.floor((r1Record.approach || '').length / 20))) : 50;
  let r1Score = Math.round((r1Base * 0.8) + ((ideaProtectionRes?.score || 0) * 0.2));

  let r2Score = r2Record ? Math.min(100, Math.max(40, Math.round((r2Record.completion_percent || 50) * 0.6 + Math.min(40, (r2Record.done_so_far || '').length / 10)))) : 50;

  // 3-Round Weighted Final Score: R1 (20%) + R2 (30%) + R3 (50%)
  const finalScore = Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));

  // Synthesize LLM Written Justification Paragraph
  let writtenJustification = `Team "${team.team_name}" achieved a final score of ${finalScore}/100 across 3 hackathon rounds. They performed strongest in Round 3 technical execution (${r3Score}/100) and problem alignment (${matchScoreRes?.score || 0}/100). Originality was scored at ${ideaProtectionRes?.score || 0}/100.`;

  try {
    const justSystemPrompt = `You are the Chief Judge of an AI Data Hackathon.
Synthesize a short, professional, 2-3 sentence written justification for the team's final score.
Highlight their strongest aspect, key technical dock/shortcoming, and mention any originality or live demo bonus/dock. Keep it under 60 words.`;

    const justUserText = `
Team Name: ${team.team_name}
Final Score: ${finalScore}/100
Round 1 (Idea & Deck): ${r1Score}/100
Round 2 (Midway Progress): ${r2Score}/100
Round 3 (Final Output): ${r3Score}/100
Problem Match: ${matchScoreRes?.score || 0}/100
ML Quality: ${mlQualityScore}/100
Demo Status: ${demoRes?.meta?.demo_loads ? 'Working Live Demo ✓' : 'Demo Unreachable ❌'}
Originality Score: ${ideaProtectionAgent.name} -> ${ideaProtectionRes?.score || 0}/100
Flags: ${JSON.stringify(ideaProtectionRes?.meta?.anomaly_flags || [])}
`;

    const rawJust = await callLLM(justSystemPrompt, justUserText, false);
    if (rawJust && rawJust.trim().length > 20) {
      writtenJustification = rawJust.trim();
    }
  } catch (err) {
    console.warn('[Phase F] Justification synthesis fallback used:', err.message);
  }

  // Build Verified vs Claimed Matrix
  const topLang = githubStats?.languages ? Object.keys(githubStats.languages)[0] || 'Code' : 'N/A';
  const commitCount = githubStats?.commit_count || (githubStats?.commits ? githubStats.commits.length : 0);
  const isRepoValid = Boolean(githubStats?.exists && (commitCount > 0 || Object.keys(githubStats?.languages || {}).length > 0));
  const demoUrlClaimed = submission.demo_link || team.demo_link || 'None';

  const verified_vs_claimed = {
    demo: {
      claimed: demoUrlClaimed,
      verified: demoRes.meta?.demo_loads ? 'Working Live URL ✓' : demoUrlClaimed !== 'None' ? 'URL Failed to Load ❌' : 'No Demo URL Provided',
      status: demoRes.meta?.demo_loads ? 'VERIFIED' : demoUrlClaimed !== 'None' ? 'FAILED' : 'SKIPPED',
      details: demoRes.feedback
    },
    repo: {
      claimed: submission.github_url || 'None',
      verified: isRepoValid ? `Active Repo (${commitCount || 1} commits, ${topLang}) ✓` : 'Repo Private or Empty ⚠️',
      status: isRepoValid ? 'VERIFIED' : 'WARNING',
      details: `Languages: ${Object.keys(githubStats?.languages || {}).join(', ') || 'None'}`
    },
    problem_match: {
      claimed: problemContext.title,
      verified: matchScoreRes.score >= 70 ? `Aligned with ${problemContext.category} (${matchScoreRes.score}%) ✓` : `Metric Alignment Warning (${matchScoreRes.score}%) ⚠️`,
      status: matchScoreRes.score >= 70 ? 'VERIFIED' : 'WARNING',
      details: `Metrics: ${problemContext.metrics}`
    }
  };

  // Compile Anomaly Flags with Severity
  const rawFlags = [
    ...(anomalyRes.meta?.anomaly_flags || []),
    ...(ideaProtectionRes.meta?.anomaly_flags || [])
  ];
  if (!demoRes.meta?.demo_loads && demoUrlClaimed !== 'None') {
    rawFlags.push('Live demo URL unreachable');
  }

  const anomaly_flags_detailed = Array.from(new Set(rawFlags)).map(f => {
    const flagText = typeof f === 'object' && f !== null ? (f.flag || f.type || f.note || JSON.stringify(f)) : String(f || '');
    const lower = flagText.toLowerCase();
    let severity = typeof f === 'object' && f !== null && f.severity ? f.severity : 'MEDIUM';
    if (lower.includes('plagiarism') || lower.includes('similarity') || lower.includes('empty') || lower.includes('unreachable') || lower.includes('fail')) {
      severity = 'HIGH';
    } else if (lower.includes('generic') || lower.includes('mismatch')) {
      severity = 'MEDIUM';
    }
    return { flag: flagText, severity };
  });

  const agentScoresJson = {
    "Round 1 Idea & Originality (20%)": r1Score,
    "Round 2 Midway Progress (30%)": r2Score,
    "Round 3 Final Technical Output (50%)": r3Score,
    "Problem–Solution Match": matchScoreRes?.score || 0,
    "ML & Data Quality": mlQualityScore,
    "Originality & Integrity": ideaProtectionRes?.score || 0,
    "Live Demo Functionality": demoRes?.score || 0,
    "Business & Industry Impact": businessImpactRes?.score || 0,
    "Code & Repo Quality": codeReviewRes?.score || 0,
    "problem_title": problemContext.title,
    "problem_category": problemContext.category
  };

  const engineerFeedbackJson = {
    "Data Quality Reviewer (Google Sr. Data Eng)": { feedback: dataQualityRes?.feedback || '', score: dataQualityRes?.score || 0 },
    "ML Model Architect (Amazon Lead ML Eng)": { feedback: mlArchitectRes?.feedback || '', score: mlArchitectRes?.score || 0 },
    "Business Impact Analyst (Netflix Sr. Analyst)": { feedback: businessImpactRes?.feedback || '', score: businessImpactRes?.score || 0 },
    "Code & Repo Reviewer (Microsoft Staff Eng)": { feedback: codeReviewRes?.feedback || '', score: codeReviewRes?.score || 0 },
    "Idea Protection & Originality Agent": { feedback: ideaProtectionRes?.feedback || '', score: ideaProtectionRes?.score || 0 },
    "Live Demo Tester": {
      score: demoRes?.score || 0,
      feedback: demoRes?.feedback || '',
      checklist: demoRes?.meta?.checklist || []
    }
  };

  const scorecardRecord = {
    id: `ans_${teamId}`,
    team_id: teamId,
    run_id: runId,
    run_status: 'completed',
    current_phase: 'Completed',
    run_log: runLog,
    problem_title: problemContext.title,
    problem_category: problemContext.category,
    problem_metrics: problemContext.metrics,
    agent_scores_json: agentScoresJson,
    engineer_feedback_json: engineerFeedbackJson,
    written_justification: writtenJustification,
    verified_vs_claimed: verified_vs_claimed,
    anomaly_flags_detailed: anomaly_flags_detailed,
    anomaly_flags: anomaly_flags_detailed.map(a => a.flag),
    demo_checklist_json: demoRes.meta?.checklist || [],
    demo_screenshots: demoRes.meta?.screenshots || [],
    originality_score: ideaProtectionRes.score,
    final_score: finalScore,
    rank: null,
    analyzed_at: new Date().toISOString()
  };

  const freshDb = readDb();
  const existingIdx = freshDb.analysis_results.findIndex(a => a.team_id === teamId);
  if (existingIdx >= 0) {
    freshDb.analysis_results[existingIdx] = scorecardRecord;
  } else {
    freshDb.analysis_results.push(scorecardRecord);
  }

  // Update round_status in DB
  if (!freshDb.round_status) freshDb.round_status = [];
  
  let rs1 = freshDb.round_status.find(r => r.team_id === teamId && r.round === 1);
  if (rs1) { rs1.status = 'scored'; rs1.score = r1Score; }
  else { freshDb.round_status.push({ id: `rs1_${teamId}`, team_id: teamId, round: 1, status: 'scored', score: r1Score, weight: 0.20, scored_at: new Date().toISOString() }); }

  let rs2 = freshDb.round_status.find(r => r.team_id === teamId && r.round === 2);
  if (rs2) { rs2.status = 'scored'; rs2.score = r2Score; }
  else { freshDb.round_status.push({ id: `rs2_${teamId}`, team_id: teamId, round: 2, status: 'scored', score: r2Score, weight: 0.30, scored_at: new Date().toISOString() }); }

  let rs3 = freshDb.round_status.find(r => r.team_id === teamId && r.round === 3);
  if (rs3) { rs3.status = 'scored'; rs3.score = r3Score; }
  else { freshDb.round_status.push({ id: `rs3_${teamId}`, team_id: teamId, round: 3, status: 'scored', score: r3Score, weight: 0.50, scored_at: new Date().toISOString() }); }

  const teamInDb = freshDb.teams.find(t => t.id === teamId);
  if (teamInDb) {
    teamInDb.final_score = finalScore;
    teamInDb.submission_status = 'evaluated';
  }

  writeDb(freshDb);
  recalculateRanks();

  const totalDurationSeconds = Number(((Date.now() - startTime) / 1000).toFixed(2));
  console.log(`\n🎉 [DAG Orchestrator] 6-Phase Pipeline Finished for Team "${team.team_name}" in ${totalDurationSeconds}s. Final Score: ${finalScore}/100\n`);

  return {
    success: true,
    run_id: runId,
    team_id: teamId,
    team_name: team.team_name,
    run_status: 'completed',
    final_score: finalScore,
    duration_seconds: totalDurationSeconds,
    written_justification: writtenJustification,
    verified_vs_claimed: verified_vs_claimed,
    anomaly_flags_detailed: anomaly_flags_detailed,
    agent_scores: agentScoresJson,
    engineer_feedback: engineerFeedbackJson,
    run_log: runLog
  };
}
