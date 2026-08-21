import { createAgent } from './framework.js';
import { isDlActive, predictDLScore } from '../judge/dl/rankModel.js';

export const dlRankerAgent = createAgent({
  name: 'Deep Learning Neural Ranker',
  role: 'TensorFlow/Keras Neural Ranker Predictor',
  timeoutMs: 20000,
  async run(ctx) {
    if (!isDlActive()) {
      return {
        score: null,
        feedback: '[DL Ranker]: Model inactive or skipped (weighted blend active).',
        raw: null,
        meta: { skipped: true }
      };
    }

    const prediction = await predictDLScore({
      description: ctx.submission.description,
      problemTitle: ctx.problemTitle,
      problemDesc: ctx.problemDesc,
      engineeredFeatures: []
    });

    if (!prediction) {
      return {
        score: null,
        feedback: '[DL Ranker]: Prediction returned null, falling back to weighted blend.',
        raw: null,
        meta: { skipped: true }
      };
    }

    return {
      score: prediction.score,
      feedback: `[DL Ranker]: Neural ranker predicted score is ${prediction.score}/100 (Confidence: ${Math.round(prediction.confidence * 100)}%).`,
      raw: prediction,
      meta: { model_version: prediction.model_version, confidence: prediction.confidence }
    };
  }
});
