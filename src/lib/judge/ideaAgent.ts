import { Round1Idea, ProblemStatement } from '../jsonDb';

export interface IdeaEvaluationResult {
  score: number; // 0 to 100
  feedback: string;
  recommendations: string[];
  breakdown: {
    problem_clarity: number;      // 0-25
    technical_approach: number;   // 0-35
    roadmap_realism: number;      // 0-25
    domain_relevance: number;     // 0-15
  };
}

import { Round1Idea, ProblemStatement, readDb, writeDb } from '../jsonDb';
import { evaluateIdeaDeck, IdeaDeckEvaluation } from './ideaDeckAgent';

export interface IdeaEvaluationResult {
  score: number; // 0 to 100
  textScore: number;
  deckEvaluation: IdeaDeckEvaluation | null;
  feedback: string;
  recommendations: string[];
  breakdown: {
    problem_clarity: number;      // 0-25
    technical_approach: number;   // 0-35
    roadmap_realism: number;      // 0-25
    domain_relevance: number;     // 0-15
  };
}

export async function evaluateRound1IdeaAsync(
  idea: Round1Idea | null,
  problem: ProblemStatement | null
): Promise<IdeaEvaluationResult> {
  const db = readDb();
  const deckWeight = db.settings?.deck_weight_round1 ?? 0.60;

  if (!idea) {
    return {
      score: 0,
      textScore: 0,
      deckEvaluation: null,
      feedback: "No Round 1 proposal was submitted by the team.",
      recommendations: ["Submit Round 1 proposal with problem understanding, technical approach, and presentation deck."],
      breakdown: {
        problem_clarity: 0,
        technical_approach: 0,
        roadmap_realism: 0,
        domain_relevance: 0
      }
    };
  }

  // 1. Compute Text Fields Evaluation
  const puText = (idea.problem_understanding || '').trim();
  let problemClarity = Math.min(25, Math.max(5, Math.floor(puText.length / 15)));
  const domainKeywords = ['dataset', 'anomaly', 'feature', 'distribution', 'business', 'metric', 'objective', 'trend', 'customer', 'latency'];
  let kwCount = 0;
  domainKeywords.forEach(kw => {
    if (puText.toLowerCase().includes(kw)) kwCount++;
  });
  problemClarity = Math.min(25, problemClarity + kwCount * 2);

  const appText = (idea.approach || '').trim();
  let technicalApproach = Math.min(35, Math.max(10, Math.floor(appText.length / 12)));
  const techStackKeywords = ['xgboost', 'random forest', 'transformer', 'pipeline', 'eda', 'cleaning', 'imputation', 'api', 'fastapi', 'streamlit', 'postgresql', 'vector', 'embedding', 'regression', 'classification'];
  let techKwCount = 0;
  techStackKeywords.forEach(kw => {
    if (appText.toLowerCase().includes(kw)) techKwCount++;
  });
  technicalApproach = Math.min(35, technicalApproach + techKwCount * 2.5);

  const planText = (idea.plan_24h || '').trim();
  let roadmapRealism = Math.min(25, Math.max(5, Math.floor(planText.length / 15)));
  const timeKeywords = ['hour', 'h0', 'h6', 'h12', 'h18', 'h24', 'milestone', 'phase', 'step', 'baseline', 'testing'];
  let timeKwCount = 0;
  timeKeywords.forEach(kw => {
    if (planText.toLowerCase().includes(kw)) timeKwCount++;
  });
  roadmapRealism = Math.min(25, roadmapRealism + timeKwCount * 2);

  let domainRelevance = 10;
  if (problem) {
    const pTitle = (problem.title || '').toLowerCase();
    if (idea.title && idea.title.toLowerCase().split(' ').some(w => w.length > 3 && pTitle.includes(w))) {
      domainRelevance += 3;
    }
  }
  if (idea.pitch_link && idea.pitch_link.startsWith('http')) {
    domainRelevance += 2;
  }
  domainRelevance = Math.min(15, domainRelevance);

  const textScore = Math.min(100, Math.max(20, Math.round(problemClarity + technicalApproach + roadmapRealism + domainRelevance)));

  // 2. Compute Idea Deck Agent Evaluation
  const deckEval = await evaluateIdeaDeck({
    deckText: idea.deck_text,
    deckPages: idea.deck_pages,
    problemTitle: problem?.title,
    problemCategory: problem?.category,
    problemDescription: problem?.description,
    title: idea.title,
    problemUnderstanding: idea.problem_understanding,
    approach: idea.approach,
    plan24h: idea.plan_24h
  });

  // 3. Score Blending Logic
  let finalScore = textScore;
  if (!deckEval.skipped && deckEval.score !== null) {
    const textWeight = 1 - deckWeight;
    finalScore = Math.round((deckWeight * deckEval.score) + (textWeight * textScore));
  }
  finalScore = Math.min(100, Math.max(0, finalScore));

  const recommendations: string[] = [];
  if (problemClarity < 18) recommendations.push("Provide deeper domain context and clarify business impact metrics.");
  if (technicalApproach < 25) recommendations.push("Specify exact ML algorithms, feature scaling, and validation strategy.");
  if (roadmapRealism < 18) recommendations.push("Break down the 24-hour timeline into explicit 6-hour milestone targets.");
  if (deckEval.actionableSuggestion) recommendations.push(`[Presentation Deck]: ${deckEval.actionableSuggestion}`);

  let feedback = `[Round 1 AI Audit]: Round 1 proposal scored at ${finalScore}/100.`;
  if (!deckEval.skipped && deckEval.score !== null) {
    feedback += ` Deck Score: ${deckEval.score}/100 (${Math.round(deckWeight * 100)}%), Proposal Text: ${textScore}/100 (${Math.round((1 - deckWeight) * 100)}%). ${deckEval.feedback}`;
  } else {
    feedback += ` Proposal Text: ${textScore}/100. Upload a presentation deck (.pptx or .pdf) to unlock 60% deck weight scoring.`;
  }

  // 4. Save idea_deck_json inside AnalysisResult if present
  try {
    const targetAnalysis = db.analysis_results.find(a => a.team_id === idea.team_id);
    if (targetAnalysis) {
      targetAnalysis.idea_deck_json = {
        deck_url: idea.deck_url || null,
        deck_pages: idea.deck_pages || 0,
        deck_filename: idea.deck_filename || null,
        deck_score: deckEval.score,
        text_score: textScore,
        blended_score: finalScore,
        deck_weight: deckWeight,
        alignment: deckEval.alignment,
        per_section: deckEval.perSection,
        section_feedback: deckEval.sectionFeedback,
        actionable_suggestion: deckEval.actionableSuggestion,
        evaluated_at: new Date().toISOString()
      };
      writeDb(db);
    }
  } catch (e) {
    console.warn('Could not store idea_deck_json in analysis_results:', e);
  }

  return {
    score: finalScore,
    textScore,
    deckEvaluation: deckEval,
    feedback,
    recommendations,
    breakdown: {
      problem_clarity: problemClarity,
      technical_approach: technicalApproach,
      roadmap_realism: roadmapRealism,
      domain_relevance: domainRelevance
    }
  };
}

export function evaluateRound1Idea(
  idea: Round1Idea | null,
  problem: ProblemStatement | null
): IdeaEvaluationResult {
  if (!idea) {
    return {
      score: 0,
      textScore: 0,
      deckEvaluation: null,
      feedback: "No Round 1 proposal was submitted by the team.",
      recommendations: ["Submit Round 1 proposal with problem understanding and technical approach."],
      breakdown: {
        problem_clarity: 0,
        technical_approach: 0,
        roadmap_realism: 0,
        domain_relevance: 0
      }
    };
  }

  const puText = (idea.problem_understanding || '').trim();
  let problemClarity = Math.min(25, Math.max(5, Math.floor(puText.length / 15)));
  const domainKeywords = ['dataset', 'anomaly', 'feature', 'distribution', 'business', 'metric', 'objective', 'trend', 'customer', 'latency'];
  let kwCount = 0;
  domainKeywords.forEach(kw => {
    if (puText.toLowerCase().includes(kw)) kwCount++;
  });
  problemClarity = Math.min(25, problemClarity + kwCount * 2);

  const appText = (idea.approach || '').trim();
  let technicalApproach = Math.min(35, Math.max(10, Math.floor(appText.length / 12)));
  const techStackKeywords = ['xgboost', 'random forest', 'transformer', 'pipeline', 'eda', 'cleaning', 'imputation', 'api', 'fastapi', 'streamlit', 'postgresql', 'vector', 'embedding', 'regression', 'classification'];
  let techKwCount = 0;
  techStackKeywords.forEach(kw => {
    if (appText.toLowerCase().includes(kw)) techKwCount++;
  });
  technicalApproach = Math.min(35, technicalApproach + techKwCount * 2.5);

  const planText = (idea.plan_24h || '').trim();
  let roadmapRealism = Math.min(25, Math.max(5, Math.floor(planText.length / 15)));
  const timeKeywords = ['hour', 'h0', 'h6', 'h12', 'h18', 'h24', 'milestone', 'phase', 'step', 'baseline', 'testing'];
  let timeKwCount = 0;
  timeKeywords.forEach(kw => {
    if (planText.toLowerCase().includes(kw)) timeKwCount++;
  });
  roadmapRealism = Math.min(25, roadmapRealism + timeKwCount * 2);

  let domainRelevance = 10;
  if (problem) {
    const pTitle = (problem.title || '').toLowerCase();
    if (idea.title && idea.title.toLowerCase().split(' ').some(w => w.length > 3 && pTitle.includes(w))) {
      domainRelevance += 3;
    }
  }
  if (idea.pitch_link && idea.pitch_link.startsWith('http')) {
    domainRelevance += 2;
  }
  domainRelevance = Math.min(15, domainRelevance);

  const textScore = Math.min(100, Math.max(20, Math.round(problemClarity + technicalApproach + roadmapRealism + domainRelevance)));

  const recommendations = [];
  if (problemClarity < 18) recommendations.push("Provide deeper domain context and clarify business impact metrics.");
  if (technicalApproach < 25) recommendations.push("Specify exact ML algorithms, feature scaling, and validation strategy.");
  if (roadmapRealism < 18) recommendations.push("Break down the 24-hour timeline into explicit 6-hour milestone targets.");
  if (!idea.pitch_link) recommendations.push("Include a link to an architecture diagram or slide deck for bonus clarity.");

  return {
    score: textScore,
    textScore,
    deckEvaluation: null,
    feedback: `[Senior Data Scientist Audit]: Round 1 idea evaluated at ${textScore}/100.`,
    recommendations,
    breakdown: {
      problem_clarity: problemClarity,
      technical_approach: technicalApproach,
      roadmap_realism: roadmapRealism,
      domain_relevance: domainRelevance
    }
  };
}
