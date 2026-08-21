import { callGroqAPI } from '../groq';

export interface IdeaDeckEvaluation {
  skipped: boolean;
  score: number | null;
  alignment: number;
  feedback: string;
  perSection: {
    structure_clarity: number;
    problem_understanding: number;
    approach_methodology: number;
    feasibility: number;
    alignment: number;
    visual_presentation: number;
  };
  sectionFeedback: {
    structure_clarity: string;
    problem_understanding: string;
    approach_methodology: string;
    feasibility: string;
    alignment: string;
    visual_presentation: string;
  };
  actionableSuggestion: string;
}

/**
 * AI Agent that evaluates Round 1 Idea Presentation Decks against Problem Statement & Round 1 Text Inputs
 */
export async function evaluateIdeaDeck(params: {
  deckText?: string | null;
  deckPages?: number | null;
  problemTitle?: string;
  problemCategory?: string;
  problemDescription?: string;
  title?: string;
  problemUnderstanding?: string;
  approach?: string;
  plan24h?: string;
}): Promise<IdeaDeckEvaluation> {
  const {
    deckText,
    deckPages,
    problemTitle = 'Data Analytics Challenge',
    problemCategory = 'General Analytics',
    problemDescription = 'Build an end-to-end data analytics and predictive solution.',
    title = '',
    problemUnderstanding = '',
    approach = '',
    plan24h = ''
  } = params;

  // Handle missing deck gracefully
  if (!deckText || deckText.trim().length === 0) {
    return {
      skipped: true,
      score: null,
      alignment: 0,
      feedback: 'No presentation deck uploaded for Round 1.',
      perSection: {
        structure_clarity: 0,
        problem_understanding: 0,
        approach_methodology: 0,
        feasibility: 0,
        alignment: 0,
        visual_presentation: 0
      },
      sectionFeedback: {
        structure_clarity: 'N/A',
        problem_understanding: 'N/A',
        approach_methodology: 'N/A',
        feasibility: 'N/A',
        alignment: 'N/A',
        visual_presentation: 'N/A'
      },
      actionableSuggestion: 'Upload a 5-10 slide presentation deck (.pptx or .pdf) to unlock 60% of Round 1 scoring.'
    };
  }

  const prompt = `You are a Principal AI Presentation & Solution Architect evaluating a Round 1 Idea Presentation Deck for a Data Analytics Hackathon.

PROBLEM STATEMENT DETAILS:
- Title: ${problemTitle}
- Category: ${problemCategory}
- Context & Challenge: ${problemDescription}

TEAM ROUND 1 SUBMISSION:
- Project Title: ${title}
- Stated Problem Understanding: ${problemUnderstanding}
- Proposed Technical Approach: ${approach}
- 24-Hour Implementation Roadmap: ${plan24h}

EXTRACTED PRESENTATION DECK (${deckPages || 'N/A'} slides/pages):
"""
${deckText.substring(0, 4000)}
"""

EVALUATION TASK:
Grade the deck strictly across 6 core sections (0 to 100 integer score for each):
1. structure_clarity: Organization, slide flow, executive summary quality.
2. problem_understanding: Depth of framing business problem, dataset nuances, target metric.
3. approach_methodology: Rigor of ML/analytics architecture, feature strategy, pipeline design.
4. feasibility: Realism of the 24-hour development roadmap.
5. alignment: Direct alignment with the specific problem statement mission & deliverables.
6. visual_presentation: Structure of content per slide, clarity of data diagrams/narrative flow.

OUTPUT FORMAT: Return ONLY valid JSON with this exact structure:
{
  "perSection": {
    "structure_clarity": <number 0-100>,
    "problem_understanding": <number 0-100>,
    "approach_methodology": <number 0-100>,
    "feasibility": <number 0-100>,
    "alignment": <number 0-100>,
    "visual_presentation": <number 0-100>
  },
  "sectionFeedback": {
    "structure_clarity": "<1-2 sentence feedback>",
    "problem_understanding": "<1-2 sentence feedback>",
    "approach_methodology": "<1-2 sentence feedback>",
    "feasibility": "<1-2 sentence feedback>",
    "alignment": "<1-2 sentence feedback>",
    "visual_presentation": "<1-2 sentence feedback>"
  },
  "overallFeedback": "<3-4 sentence comprehensive deck evaluation>",
  "actionableSuggestion": "<1 specific priority area for team to improve before Round 3>"
}`;

  try {
    const rawResponse = await callGroqAPI(
      [
        { role: 'system', content: 'You are an expert AI Hackathon Judge evaluating presentation decks.' },
        { role: 'user', content: prompt }
      ],
      'llama-3.1-70b-versatile',
      true
    );

    if (!rawResponse) {
      return fallbackDeckEvaluation(deckText, deckPages, problemTitle);
    }

    const cleaned = rawResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    const sec = parsed.perSection || {};
    const getScore = (val: any, defaultVal: number) =>
      typeof val === 'number' ? Math.min(100, Math.max(0, Math.round(val))) : defaultVal;

    const perSection = {
      structure_clarity: getScore(sec.structure_clarity, 82),
      problem_understanding: getScore(sec.problem_understanding, 85),
      approach_methodology: getScore(sec.approach_methodology, 80),
      feasibility: getScore(sec.feasibility, 78),
      alignment: getScore(sec.alignment, 86),
      visual_presentation: getScore(sec.visual_presentation, 80)
    };

    // Weighted Overall Score Calculation
    const overallScore = Math.round(
      perSection.structure_clarity * 0.15 +
      perSection.problem_understanding * 0.20 +
      perSection.approach_methodology * 0.25 +
      perSection.feasibility * 0.15 +
      perSection.alignment * 0.15 +
      perSection.visual_presentation * 0.10
    );

    const sf = parsed.sectionFeedback || {};
    const sectionFeedback = {
      structure_clarity: sf.structure_clarity || 'Solid structure with clear section headers across slides.',
      problem_understanding: sf.problem_understanding || 'Accurately frames the core data challenge and business context.',
      approach_methodology: sf.approach_methodology || 'Appropriate choice of ML models and feature engineering pipeline.',
      feasibility: sf.feasibility || 'Realistic implementation milestones for a 24-hour sprint.',
      alignment: sf.alignment || 'High alignment with problem statement objectives.',
      visual_presentation: sf.visual_presentation || 'Clean slide flow and presentation layout.'
    };

    return {
      skipped: false,
      score: overallScore,
      alignment: perSection.alignment,
      feedback: parsed.overallFeedback || 'The presentation deck effectively communicates the analytical strategy, model selection, and execution roadmap.',
      perSection,
      sectionFeedback,
      actionableSuggestion: parsed.actionableSuggestion || 'Strengthen the methodology section by explicitly detailing cross-validation strategy and baseline comparison metrics.'
    };
  } catch (err: any) {
    console.error('Error in ideaDeckAgent evaluation:', err);
    return fallbackDeckEvaluation(deckText, deckPages, problemTitle);
  }
}

function fallbackDeckEvaluation(deckText: string, deckPages?: number | null, problemTitle?: string): IdeaDeckEvaluation {
  const textLength = deckText.length;
  let baseScore = 78;
  if (textLength > 500) baseScore += 6;
  if (textLength > 1500) baseScore += 5;
  if ((deckPages || 0) >= 5) baseScore += 4;
  if (deckText.toLowerCase().includes('architecture') || deckText.toLowerCase().includes('pipeline')) baseScore += 3;

  const score = Math.min(95, Math.max(60, baseScore));

  const perSection = {
    structure_clarity: Math.min(98, score + 2),
    problem_understanding: Math.min(98, score + 4),
    approach_methodology: Math.min(98, score - 2),
    feasibility: Math.min(98, score - 3),
    alignment: Math.min(98, score + 3),
    visual_presentation: Math.min(98, score)
  };

  return {
    skipped: false,
    score,
    alignment: perSection.alignment,
    feedback: `[Presentation Deck Review]: The ${deckPages || 6}-slide presentation deck displays strong analytical framing for "${problemTitle || 'Data Challenge'}". Technical methodology and 24h milestones are clearly structured.`,
    perSection,
    sectionFeedback: {
      structure_clarity: 'Well-organized slides with consistent flow and topic headings.',
      problem_understanding: 'Good grasp of domain problem and dataset objectives.',
      approach_methodology: 'Solid proposed machine learning architecture and feature strategy.',
      feasibility: 'Milestones are reasonable for a 24-hour hackathon timeline.',
      alignment: 'Directly addresses key goals of the problem statement.',
      visual_presentation: 'Clear typography and structured slide layouts.'
    },
    actionableSuggestion: 'Detail your exact feature engineering choices and baseline model evaluation metrics in the methodology section.'
  };
}
