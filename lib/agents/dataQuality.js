import { createAgent } from './framework.js';
import { runDataQualityEngineer } from '../judge/engineers.js';
import { getProblemContext } from '../judge/problemContext.js';

export const dataQualityAgent = createAgent({
  name: 'Data Quality Reviewer',
  role: 'Google Senior Data Engineer',
  timeoutMs: 30000,
  async run(ctx) {
    const pCtx = ctx.problemContext || getProblemContext(ctx.problem?.id || ctx.team?.problem_statement_id);
    const res = await runDataQualityEngineer({
      projectDescription: ctx.submission?.description || '',
      readmeContent: ctx.githubStats?.readme_content || '',
      languages: ctx.githubStats?.languages || {},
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
