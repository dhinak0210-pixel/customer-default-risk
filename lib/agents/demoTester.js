import { createAgent } from './framework.js';
import { evaluateDemo } from '../judge/browserDemoAgent.js';

export const demoTesterAgent = createAgent({
  name: 'Live Demo Tester',
  role: 'BrowserDemoAgent & Playwright QA Evaluator',
  timeoutMs: 60000,
  async run(ctx) {
    const demoRes = await evaluateDemo(ctx);

    return {
      score: demoRes.demo_functionality_score,
      feedback: demoRes.summary,
      raw: demoRes,
      meta: {
        demo_loads: demoRes.demo_loads,
        load_time_seconds: demoRes.load_time_seconds,
        checklist: demoRes.feature_checklist_json,
        screenshots: demoRes.screenshot_urls,
        browser_signals: demoRes.browser_signals,
        interactions_log: demoRes.interactions_log
      }
    };
  }
});
