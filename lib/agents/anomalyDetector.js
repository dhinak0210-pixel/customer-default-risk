import { createAgent } from './framework.js';
import { detectAnomalies } from '../judge/ml.js';

export const anomalyDetectorAgent = createAgent({
  name: 'Anomaly Audit Detector',
  role: 'Multi-layered Security & Authenticity Auditor',
  timeoutMs: 25000,
  async run(ctx) {
    const flags = await detectAnomalies(
      ctx.team,
      ctx.githubStats || { exists: false },
      ctx.demoResult || { demo_loads: false },
      ctx.matchScore || 50,
      ctx.submission.submitted_at,
      ctx.allTeamScores || []
    );

    return {
      score: Math.max(0, 100 - (flags.length * 15)),
      feedback: flags.length > 0 
        ? `[Anomaly Detector]: ${flags.length} anomaly flag(s) detected.`
        : '[Anomaly Detector]: Clean submission. No anomaly flags detected.',
      raw: flags,
      meta: { anomaly_flags: flags }
    };
  }
});
