import { createAgent } from './framework.js';
import { runCodeReviewer } from '../judge/engineers.js';
import { getProblemContext } from '../judge/problemContext.js';

export const codeReviewerAgent = createAgent({
  name: 'Code & Repo Reviewer',
  role: 'Microsoft Staff Engineer',
  timeoutMs: 30000,
  async run(ctx) {
    const pCtx = ctx.problemContext || getProblemContext(ctx.problem?.id || ctx.team?.problem_statement_id);
    const res = await runCodeReviewer({
      projectDescription: ctx.submission?.description,
      readmeContent: ctx.githubStats?.readme_content,
      languages: ctx.githubStats?.languages,
      githubStats: ctx.githubStats,
      problemContext: pCtx
    });
    return {
      score: res.score,
      feedback: res.feedback,
      raw: res,
      meta: { recommendations: res.recommendations || [] }
    };
  }
});
