import { callGemini, AgentResponse } from './gemini';
import { GitHubRepoStats } from './github';

// 1. DataQualityEngineer (Google Senior Data Engineer)
export async function runDataQualityEngineer(
  projectDesc: string,
  readmeText: string
): Promise<AgentResponse> {
  const systemPrompt = `You are a Senior Data Engineer at Google specializing in large-scale data quality, ETL pipelines, feature engineering, and data validation.
Your goal is to evaluate the hackathon project's data engineering rigor based on:
1. Dataset handling & data ingestion strategy.
2. Data cleaning, outlier detection, and missing-data treatment.
3. Feature engineering & transformation logic.
4. Data pipeline robustness.

Provide a score from 0 to 100 and precise, professional Google engineering feedback.`;

  const userText = `PROJECT DESCRIPTION:
${projectDesc}

README & DATA PIPELINE NOTES:
${readmeText.substring(0, 2500)}`;

  return callGemini(systemPrompt, userText);
}

// 2. MLModelArchitect (Amazon Lead ML Engineer)
export async function runMLModelArchitect(
  projectDesc: string
): Promise<AgentResponse> {
  const systemPrompt = `You are a Lead ML Engineer at Amazon Web Services (AWS) specializing in production Machine Learning systems, model architecture, training pipelines, and MLOps.
Your goal is to evaluate the hackathon project's machine learning design based on:
1. Model selection suitability for the problem.
2. Training methodology, hyperparameter tuning, and cross-validation.
3. Evaluation metrics (e.g., Accuracy, F1-score, RMSE, ROC-AUC) and error analysis.
4. Prevention of overfitting, data leakage, and reproducibility.

Provide a score from 0 to 100 and sharp, actionable Amazon ML engineering feedback.`;

  const userText = `PROJECT DESCRIPTION & ML METHODOLOGY:
${projectDesc}`;

  return callGemini(systemPrompt, userText);
}

// 3. BusinessImpactAnalyst (Netflix Senior Data Analyst)
export async function runBusinessImpactAnalyst(
  projectDesc: string,
  problemTitle: string,
  problemDesc: string
): Promise<AgentResponse> {
  const systemPrompt = `You are a Senior Data Analyst at Netflix focusing on business intelligence, decision science, executive metrics, and practical impact.
Your goal is to evaluate whether this hackathon project effectively solves the assigned business challenge based on:
1. Alignment with the core business problem statement.
2. Actionable clarity of data insights and executive recommendations.
3. Quantifiable ROI, metric impact, or strategic value.
4. Storytelling & clarity of presentation.

Provide a score from 0 to 100 and constructive Netflix business analytics feedback.`;

  const userText = `ASSIGNED PROBLEM STATEMENT:
Title: ${problemTitle}
Details: ${problemDesc}

TEAM PROJECT SOLUTION & INSIGHTS:
${projectDesc}`;

  return callGemini(systemPrompt, userText);
}

// 4. CodeReviewer (Microsoft Staff Engineer)
export async function runCodeReviewer(
  githubStats: GitHubRepoStats,
  githubUrl: string
): Promise<AgentResponse> {
  // If repo is private or nonexistent, return score 0 immediately
  if (!githubStats.exists) {
    return {
      score: 0,
      feedback: `[Microsoft Staff Engineer Review]: Evaluation failed. The GitHub repository (${githubUrl}) is either private or does not exist. Repositories must be publicly accessible for code review.`,
      recommendations: [
        'Make the GitHub repository public in repository settings.',
        'Ensure the GitHub URL provided in submission is correct.'
      ]
    };
  }

  const systemPrompt = `You are a Staff Engineer at Microsoft focused on software architecture, code quality, open-source maintainability, documentation, and commit discipline.
Your goal is to evaluate the hackathon project's codebase quality based on:
1. Repository structure and project layout.
2. README quality, installation instructions, and architecture documentation.
3. Commit activity count and development progression.
4. Language distribution and reproducibility.

Provide a score from 0 to 100 and thorough Microsoft staff engineer code review feedback.`;

  const languagesText = githubStats.languages
    ? Object.entries(githubStats.languages).map(([lang, bytes]) => `${lang}: ${bytes} bytes`).join(', ')
    : 'Not detected';

  const userText = `GITHUB REPOSITORY METRICS:
Repository: ${githubStats.owner}/${githubStats.repo}
Description: ${githubStats.description}
Default Branch: ${githubStats.default_branch}
Commit Count: ${githubStats.commit_count}
Languages: ${languagesText}
Stars: ${githubStats.stars} | Forks: ${githubStats.forks}

README FILE CONTENT:
${githubStats.readme_content?.substring(0, 3000) || 'No README file found.'}`;

  return callGemini(systemPrompt, userText);
}
