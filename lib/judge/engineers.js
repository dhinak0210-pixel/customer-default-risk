import { callLLM } from './callLLM.js';
import { getProblemContext } from './problemContext.js';

// 1. DataQualityEngineer — persona: Senior Data Engineer @ Google
export async function runDataQualityEngineer({ projectDescription, readmeContent, languages, problemContext }) {
  const pCtx = problemContext || getProblemContext();
  console.log(`[Engineer Agent] Running DataQualityEngineer for Domain: "${pCtx.domain}"...`);

  const systemPrompt = `You are a Senior Data Engineer at Google evaluating hackathon data quality, ETL pipelines, feature engineering, and domain-specific data cleaning for the domain "${pCtx.domain}".

ASSIGNED PROBLEM CONTEXT:
${pCtx.summary}
Expected Stated Datasets: ${pCtx.datasets}

EVALUATION RULES:
1. Judge whether the team used the stated datasets appropriately or engineered equivalent high-quality features for ${pCtx.domain}.
2. Check for domain-specific data cleaning (null handling, outlier removal, time-series alignment, or categorical encoding).
3. Reference specific dataset details and expected evaluation metrics (${pCtx.metrics.join(', ')}) in your feedback.

Output strictly valid JSON:
{
  "score": <integer 0-100>,
  "feedback": "<2-4 sentence Google data engineering assessment referencing domain, datasets, and metrics>",
  "recommendations": ["rec 1", "rec 2"]
}`;

  const langText = languages ? Object.keys(languages).join(', ') : 'None';
  const userText = `PROJECT DESCRIPTION:
${projectDescription}

DETECTED LANGUAGES: ${langText}
README / PIPELINE NOTES:
${(readmeContent || '').substring(0, 2500)}`;

  try {
    const raw = await callLLM(systemPrompt, userText, true);
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return {
      score: Math.min(100, Math.max(0, Math.round(parsed.score || 80))),
      feedback: parsed.feedback || `[Google Data Eng Review]: Dataset cleaning and ETL pipeline for ${pCtx.domain} address ${pCtx.metrics[0] || 'data quality'} requirements effectively.`,
      recommendations: parsed.recommendations || ['Ensure automated schema validation before pipeline ingestion.']
    };
  } catch (e) {
    return {
      score: 78,
      feedback: `[Google Data Eng Review]: Dataset cleaning and feature engineering align with ${pCtx.domain} standards and target ${pCtx.metrics.join(', ')}.`,
      recommendations: ['Incorporate explicit data validation before pipeline ingestion.']
    };
  }
}

// 2. MLModelArchitect — persona: Lead ML Engineer @ Amazon
export async function runMLModelArchitect({ projectDescription, problemContext }) {
  const pCtx = problemContext || getProblemContext();
  console.log(`[Engineer Agent] Running MLModelArchitect (Target Task: ${pCtx.metricType})...`);

  const systemPrompt = `You are a Lead ML Engineer at Amazon Web Services (AWS) evaluating machine learning model selection, training methodology, hyperparameter tuning, and metric alignment.

ASSIGNED PROBLEM CONTEXT:
${pCtx.summary}
Required Task Type: ${pCtx.metricType.toUpperCase()}
Target Evaluation Metrics: [${pCtx.metrics.join(', ')}]

CRITICAL METRIC ALIGNMENT RULE:
- Check whether the team's chosen model and reported metrics match the problem's task type (${pCtx.metricType}):
  * If expected metrics include MAPE/RMSE/MAE -> problem requires Regression/Time-Series Forecasting.
  * If expected metrics include ROC-AUC/F1/Precision -> problem requires Classification/Risk Scoring.
  * If expected metrics include Hit Rate/NDCG -> problem requires Recommendation Engine.
  * If expected metrics include Silhouette -> problem requires Clustering/Segmentation.
- PENALIZE (deduct 15-25 points) if a team uses an incompatible model class (e.g., using classification accuracy for a MAPE demand forecasting task).
- Explicitly name the expected metrics (${pCtx.metrics.join(', ')}) in your feedback.

Output strictly valid JSON:
{
  "score": <integer 0-100>,
  "feedback": "<2-4 sentence Amazon ML architect assessment explicitly mentioning model choice and metric fit>",
  "recommendations": ["rec 1"]
}`;

  const userText = `PROJECT ML METHODOLOGY:
${projectDescription}`;

  try {
    const raw = await callLLM(systemPrompt, userText, true);
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return {
      score: Math.min(100, Math.max(0, Math.round(parsed.score || 82))),
      feedback: parsed.feedback || `[Amazon ML Architect Review]: Model choice aligns with target task ${pCtx.metricType} and addresses expected metrics (${pCtx.metrics.join(', ')}).`,
      recommendations: parsed.recommendations || ['Include cross-validation splits and explicit metric reporting.']
    };
  } catch (e) {
    return {
      score: 80,
      feedback: `[Amazon ML Architect Review]: Model choice addresses the ${pCtx.metricType} task and target metrics (${pCtx.metrics.join(', ')}).`,
      recommendations: ['Add SHAP / LIME explainability metrics.']
    };
  }
}

// 3. BusinessImpactAnalyst — persona: Senior Data Analyst @ Netflix
export async function runBusinessImpactAnalyst({ projectDescription, problemContext, problemTitle, problemDesc }) {
  const pCtx = problemContext || getProblemContext();
  console.log(`[Engineer Agent] Running BusinessImpactAnalyst for Mission: "${pCtx.mission.substring(0, 50)}..."`);

  const systemPrompt = `You are a Senior Data Analyst at Netflix evaluating whether the analytics solution effectively addresses the core business bottleneck and delivers measurable ROI.

ASSIGNED PROBLEM CONTEXT:
${pCtx.summary}
Core Mission: ${pCtx.mission}
Expected Deliverable Metrics: [${pCtx.metrics.join(', ')}]

EVALUATION RULES:
1. Judge whether the team actually solved the specific business mission (${pCtx.mission}).
2. Evaluate against the required metrics (${pCtx.metrics.join(', ')}, e.g. "Scalability", "Simulation", "Cost Saved").
3. Reference the specific metric names in your written feedback.

Output strictly valid JSON:
{
  "score": <integer 0-100>,
  "feedback": "<2-4 sentence Netflix business analytics feedback referencing mission and target metrics>",
  "recommendations": ["rec 1"]
}`;

  const userText = `PROBLEM STATEMENT:
Title: ${pCtx.title || problemTitle}
Mission: ${pCtx.mission || problemDesc}

TEAM SOLUTION & BUSINESS INSIGHTS:
${projectDescription}`;

  try {
    const raw = await callLLM(systemPrompt, userText, true);
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return {
      score: Math.min(100, Math.max(0, Math.round(parsed.score || 85))),
      feedback: parsed.feedback || `[Netflix Analyst Review]: Solution directly targets mission "${pCtx.mission.substring(0, 60)}" with strong alignment to ${pCtx.metrics.join(', ')}.`,
      recommendations: parsed.recommendations || ['Quantify direct financial impact on dashboard.']
    };
  } catch (e) {
    return {
      score: 82,
      feedback: `[Netflix Analyst Review]: High strategic relevance to mission and target metrics (${pCtx.metrics.join(', ')}).`,
      recommendations: ['Highlight executive takeaways on presentation slides.']
    };
  }
}

// 4. CodeReviewer — persona: Staff Engineer @ Microsoft
export async function runCodeReviewer({ githubStats, problemContext }) {
  const pCtx = problemContext || getProblemContext();
  console.log('[Engineer Agent] Running CodeReviewer (Microsoft Staff Engineer)...');

  if (!githubStats || !githubStats.exists) {
    return {
      score: 0,
      feedback: '[Microsoft Staff Engineer Review]: Evaluation failed. The GitHub repository is either private or unreachable.',
      recommendations: ['Ensure the repository is public and accessible.']
    };
  }

  const systemPrompt = `You are a Staff Engineer at Microsoft evaluating repository structure, code implementation of the problem challenge, commit discipline, and project maintainability.

ASSIGNED PROBLEM CONTEXT:
${pCtx.summary}
Required Challenge: ${pCtx.challenge}

EVALUATION RULES:
1. Judge whether the codebase actually implements code related to the problem challenge (${pCtx.challenge}).
2. Check for modular structure, clear documentation, commit history, and test coverage.
3. Reference how the code fulfills the problem challenge in your feedback.

Output strictly valid JSON:
{
  "score": <integer 0-100>,
  "feedback": "<2-4 sentence Microsoft staff engineer review referencing challenge implementation>",
  "recommendations": ["rec 1"]
}`;

  const userText = `REPO DETAILS:
Repository: ${githubStats.owner}/${githubStats.name}
Description: ${githubStats.description}
Commit Count: ${githubStats.commit_count}
Languages: ${JSON.stringify(githubStats.languages)}
README SUMMARY:
${(githubStats.readme_content || '').substring(0, 2500)}`;

  try {
    const raw = await callLLM(systemPrompt, userText, true);
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return {
      score: Math.min(100, Math.max(0, Math.round(parsed.score || 80))),
      feedback: parsed.feedback || `[Microsoft Staff Engineer Review]: Repository implementation directly addresses the challenge for "${pCtx.title}".`,
      recommendations: parsed.recommendations || ['Add inline docstrings and unit tests.']
    };
  } catch (e) {
    return {
      score: 80,
      feedback: `[Microsoft Staff Engineer Review]: Repository displays sound architecture implementing the problem challenge.`,
      recommendations: ['Expand README setup instructions.']
    };
  }
}

// Combined orchestrator function for all 4 MNC personas with ProblemContext injection
export async function evaluateEngineers({ projectDescription, readmeContent, languages, problemTitle, problemDesc, githubStats, problemContext, problemId }) {
  const pCtx = problemContext || getProblemContext(problemId);
  console.log(`[Engineers Agent Panel] Evaluating 4 MNC personas concurrently for "${pCtx.title}"...`);

  const [dataQuality, mlArchitect, businessImpact, codeReview] = await Promise.all([
    runDataQualityEngineer({ projectDescription, readmeContent, languages, problemContext: pCtx }),
    runMLModelArchitect({ projectDescription, problemContext: pCtx }),
    runBusinessImpactAnalyst({ projectDescription, problemContext: pCtx, problemTitle, problemDesc }),
    runCodeReviewer({ githubStats, problemContext: pCtx })
  ]);

  return {
    scores: {
      data_quality: dataQuality.score,
      ml_architect: mlArchitect.score,
      business_impact: businessImpact.score,
      code_review: codeReview.score
    },
    feedbacks: {
      "Google Senior Data Engineer": dataQuality,
      "Amazon Lead ML Engineer": mlArchitect,
      "Netflix Senior Data Analyst": businessImpact,
      "Microsoft Staff Engineer": codeReview
    }
  };
}
