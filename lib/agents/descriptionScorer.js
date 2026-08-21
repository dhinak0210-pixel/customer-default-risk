import { createAgent } from './framework.js';
import { calculateDescriptionQuality } from '../judge/ml.js';

export const descriptionScorerAgent = createAgent({
  name: 'Description Quality Scorer',
  role: 'Technical Depth & Keyword Density Auditor',
  timeoutMs: 25000,
  async run(ctx) {
    const score = await calculateDescriptionQuality(ctx.submission.description);
    return {
      score,
      feedback: `Description quality score is ${score}/100 based on technical keyword density and structural completeness.`,
      raw: { score },
      meta: { depth_score: score }
    };
  }
});
