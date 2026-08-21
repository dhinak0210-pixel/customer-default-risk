import { createAgent } from './framework.js';
import { runBusinessImpactAnalyst } from '../judge/engineers.js';
import { getProblemContext } from '../judge/problemContext.js';

export const businessImpactAgent = createAgent({
  name: 'Business Impact Analyst',
  role: 'Netflix Senior Data Analyst',
  timeoutMs: 30000,
  async run(ctx) {
    const pCtx = ctx.problemContext || getProblemContext(ctx.problem?.id || ctx.team?.problem_statement_id);
    const res = await runBusinessImpactAnalyst({
      projectDescription: ctx.submission?.description || '',
      problemTitle: ctx.problemTitle,
      problemDesc: ctx.problemDesc,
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
