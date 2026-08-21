import { createAgent } from './framework.js';
import { scorePresentationPhotos } from '../judge/ml.js';

export const photoScorerAgent = createAgent({
  name: 'Presentation Photo Scorer',
  role: 'UI/UX Visual Asset Reviewer',
  timeoutMs: 25000,
  async run(ctx) {
    const res = await scorePresentationPhotos(ctx.submission.photos || []);
    return {
      score: res.score,
      feedback: res.reason,
      raw: res,
      meta: { photo_count: (ctx.submission.photos || []).length }
    };
  }
});
