import { GitHubRepoStats } from './github';
import { DemoTestResult } from './demoTester';

export interface ScoreBreakdown {
  problem_solution_match: number;       // 30%
  ml_data_engineering_quality: number;  // 25%
  demo_functionality: number;            // 15%
  business_impact: number;               // 10%
  code_repo_quality: number;             // 10%
  presentation_photos: number;           // 5%
  description_depth: number;             // 5%
}

export interface JudgeSynthesisResult {
  final_score: number;
  breakdown: ScoreBreakdown;
  anomaly_flags: string[];
}

// Compute Description Depth & Completeness Score (0-100)
export function evaluateDescriptionQuality(description: string): number {
  if (!description) return 0;
  const len = description.length;
  let score = 50;

  if (len >= 200) score += 15;
  if (len >= 400) score += 15;
  if (len >= 600) score += 10;

  const techKeywords = ['model', 'accuracy', 'data', 'pipeline', 'analysis', 'insight', 'algorithm', 'xgboost', 'python', 'architecture', 'metrics'];
  const descLower = description.toLowerCase();
  let keywordMatches = 0;
  techKeywords.forEach(kw => {
    if (descLower.includes(kw)) keywordMatches++;
  });

  score += Math.min(10, keywordMatches * 2);
  return Math.min(100, Math.max(20, score));
}

// 7-Factor JudgeAgent Weighted Synthesis
export function synthesizeJudgeScore(params: {
  matchScore: number;
  dataQualityScore: number;
  mlModelScore: number;
  demoTestRes: DemoTestResult;
  businessImpactScore: number;
  codeReviewScore: number;
  presentationScore: number;
  projectDescription: string;
  githubStats: GitHubRepoStats;
  submittedAt?: string;
}): JudgeSynthesisResult {
  const {
    matchScore,
    dataQualityScore,
    mlModelScore,
    demoTestRes,
    businessImpactScore,
    codeReviewScore,
    presentationScore,
    projectDescription,
    githubStats,
    submittedAt
  } = params;

  // 1. Individual 7 Factors
  const problem_solution_match = matchScore;
  const ml_data_engineering_quality = Math.round((dataQualityScore + mlModelScore) / 2);
  const demo_functionality = demoTestRes.demo_functionality_score;
  const business_impact = businessImpactScore;
  const code_repo_quality = codeReviewScore;
  const presentation_photos = presentationScore;
  const description_depth = evaluateDescriptionQuality(projectDescription);

  const breakdown: ScoreBreakdown = {
    problem_solution_match,
    ml_data_engineering_quality,
    demo_functionality,
    business_impact,
    code_repo_quality,
    presentation_photos,
    description_depth
  };

  // 2. Weighted Blend Computation
  // Weights: 30%, 25%, 15%, 10%, 10%, 5%, 5%
  let rawWeightedScore = 0;
  if (demo_functionality === null || demo_functionality === undefined) {
    // Reweight remaining 6 factors (total weight = 0.85) so missing demo score is N/A, not 0
    const sumRemaining =
      (problem_solution_match * 0.30) +
      (ml_data_engineering_quality * 0.25) +
      (business_impact * 0.10) +
      (code_repo_quality * 0.10) +
      (presentation_photos * 0.05) +
      (description_depth * 0.05);
    rawWeightedScore = sumRemaining / 0.85;
  } else {
    rawWeightedScore =
      (problem_solution_match * 0.30) +
      (ml_data_engineering_quality * 0.25) +
      (demo_functionality * 0.15) +
      (business_impact * 0.10) +
      (code_repo_quality * 0.10) +
      (presentation_photos * 0.05) +
      (description_depth * 0.05);
  }

  let final_score = Math.round(rawWeightedScore);

  // 3. Compute Anomaly Flags
  const anomaly_flags: string[] = [];

  if (!demoTestRes.demo_loads) {
    anomaly_flags.push(`DEMO_UNREACHABLE: ${demoTestRes.error_reason || 'Live demo page failed to load.'}`);
    final_score = Math.max(0, final_score - 10); // Deduct 10 pts for dead demo
  }

  const failedFeatures = (demoTestRes.feature_checklist_json || []).filter(f => f.status === 'FAIL');
  if (failedFeatures.length > 0) {
    anomaly_flags.push(`DEMO_MISSING_FEATURES: ${failedFeatures.length} required feature(s) missing or failed in demo.`);
  }

  if (!githubStats.exists) {
    anomaly_flags.push(`GITHUB_REPO_UNREACHABLE: ${githubStats.error || 'Repository private or non-existent.'}`);
  } else if ((githubStats.commit_count || 0) <= 1) {
    anomaly_flags.push(`LOW_COMMIT_ACTIVITY: Repository has only ${githubStats.commit_count || 0} commit(s).`);
  }

  // Description vs Repo Language mismatch check
  if (githubStats.exists && githubStats.languages) {
    const descLower = projectDescription.toLowerCase();
    const hasPythonInDesc = descLower.includes('python') || descLower.includes('pandas') || descLower.includes('scikit');
    const hasPythonInRepo = Object.keys(githubStats.languages).some(l => l.toLowerCase() === 'python');
    if (hasPythonInDesc && !hasPythonInRepo) {
      anomaly_flags.push('DESCRIPTION_REPO_MISMATCH: Description claims Python/Pandas ML stack but Python language is absent in GitHub repository stats.');
    }
  }

  // Last-minute submission check
  if (submittedAt) {
    const subDate = new Date(submittedAt);
    if (!isNaN(subDate.getTime())) {
      const minutesBeforeLimit = (new Date().getTime() - subDate.getTime()) / (1000 * 60);
      if (minutesBeforeLimit < 15) {
        anomaly_flags.push('LAST_MINUTE_SUBMISSION: Submitted within final 15-minute window.');
      }
    }
  }

  final_score = Math.min(100, Math.max(0, final_score));

  return {
    final_score,
    breakdown,
    anomaly_flags
  };
}
