import { Round2Progress, Round1Idea } from '../jsonDb';

export interface ProgressEvaluationResult {
  score: number; // 0 to 100
  feedback: string;
  anomaly_flags: string[];
  recommendations: string[];
  breakdown: {
    claimed_completion: number;   // 0-30
    substantive_progress: number; // 0-40
    problem_solving: number;      // 0-15
    visual_evidence: number;      // 0-15
  };
}

export function evaluateRound2Progress(
  progress: Round2Progress | null,
  round1: Round1Idea | null
): ProgressEvaluationResult {
  if (!progress) {
    return {
      score: 0,
      feedback: "No Round 2 progress review was submitted by the team.",
      anomaly_flags: ["MISSING_ROUND_2_SUBMISSION"],
      recommendations: ["Submit Round 2 progress report with completion percentage and work done so far."],
      breakdown: {
        claimed_completion: 0,
        substantive_progress: 0,
        problem_solving: 0,
        visual_evidence: 0
      }
    };
  }

  const claimedPercent = Math.min(100, Math.max(0, Number(progress.completion_percent) || 0));
  const doneText = (progress.done_so_far || '').trim();
  const blockersText = (progress.blockers || '').trim();
  const photosCount = Array.isArray(progress.partial_photos) ? progress.partial_photos.length : 0;

  const anomalyFlags: string[] = [];

  // 1. Claimed Completion Alignment (0-30)
  let claimedScore = Math.round((claimedPercent / 100) * 30);

  // 2. Substantive Progress Depth (0-40)
  let substantiveScore = Math.min(40, Math.max(10, Math.floor(doneText.length / 10)));
  const implKeywords = ['dataset', 'cleaned', 'model', 'trained', 'accuracy', 'f1', 'feature', 'api', 'route', 'endpoint', 'component', 'ui', 'chart', 'plot', 'tested'];
  let implKwCount = 0;
  implKeywords.forEach(kw => {
    if (doneText.toLowerCase().includes(kw)) implKwCount++;
  });
  substantiveScore = Math.min(40, substantiveScore + implKwCount * 2.5);

  // Exaggeration Check: Claiming >80% completion with <100 chars of explanation
  if (claimedPercent >= 80 && doneText.length < 80) {
    anomalyFlags.push("COMPLETION_EXAGGERATION_FLAG: High completion claimed (80%+) with minimal documented progress.");
    substantiveScore = Math.max(10, substantiveScore - 15);
  }

  // 3. Problem Solving & Blocker Management (0-15)
  let problemSolving = 10;
  if (blockersText.length > 20) {
    problemSolving = 14;
  }

  // 4. Visual Evidence & Screenshots (0-15)
  let visualEvidence = Math.min(15, photosCount * 5);
  if (photosCount === 0 && claimedPercent >= 70) {
    recommendations_push: "Upload dashboard screenshots or ROC curve plots to substantiate claimed milestone progress.";
  }

  const totalScore = Math.min(100, Math.max(20, Math.round(claimedScore * 0.4 + substantiveScore * 0.4 + problemSolving + visualEvidence)));

  const recommendations: string[] = [];
  if (photosCount === 0) recommendations.push("Add screenshot URLs of model performance or UI to strengthen your progress evaluation.");
  if (doneText.length < 150) recommendations.push("Detail specific technical tasks completed (e.g. data cleaning steps, model hyperparameters).");
  if (!blockersText) recommendations.push("Document current technical bottlenecks to demonstrate active engineering troubleshooting.");

  return {
    score: totalScore,
    feedback: `[Hackathon Mentor Audit]: Round 2 progress evaluated at ${totalScore}/100 with ${claimedPercent}% completion claimed. ${
      anomalyFlags.length > 0 ? "Note: Exaggeration flag detected — evidence provided is lighter than claimed %." : "Solid midway momentum."
    }`,
    anomaly_flags: anomalyFlags,
    recommendations,
    breakdown: {
      claimed_completion: claimedScore,
      substantive_progress: substantiveScore,
      problem_solving: problemSolving,
      visual_evidence: visualEvidence
    }
  };
}
