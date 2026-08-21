import { createAgent } from './framework.js';
import { calculateProblemMatch } from '../judge/ml.js';
import { getProblemContext } from '../judge/problemContext.js';

export const matchScorerAgent = createAgent({
  name: 'Problem-Solution Match Scorer',
  role: 'Gemini Text Embeddings Cosine Similarity Evaluator',
  timeoutMs: 25000,
  async run(ctx) {
    const pCtx = ctx.problemContext || getProblemContext(ctx.problem?.id || ctx.team?.problem_statement_id);
    const res = await calculateProblemMatch(
      ctx.problemTitle,
      ctx.problemDesc,
      ctx.submission?.description || '',
      pCtx
    );
    return {
      score: res.score,
      feedback: res.reason,
      raw: res,
      meta: {
        embedding_match: true,
        cosine_similarity: res.cosine_similarity,
        metric_match_bonus: res.metric_match_bonus,
        matched_metrics: res.matched_metrics
      }
    };
  }
});
