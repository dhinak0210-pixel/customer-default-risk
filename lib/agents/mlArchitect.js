import { createAgent } from './framework.js';
import { runMLModelArchitect } from '../judge/engineers.js';
import { getProblemContext } from '../judge/problemContext.js';

export const mlArchitectAgent = createAgent({
  name: 'ML Model Architect',
  role: 'Amazon Lead ML Engineer',
  timeoutMs: 30000,
  async run(ctx) {
    const pCtx = ctx.problemContext || getProblemContext(ctx.problem?.id || ctx.team?.problem_statement_id);
    const res = await runMLModelArchitect({
      projectDescription: ctx.submission?.description || '',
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
