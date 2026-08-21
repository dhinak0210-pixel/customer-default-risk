import { evaluateDemo } from './lib/judge/browserDemoAgent.js';

async function testBrowserDemoAgent() {
  console.log('============================================================');
  console.log('🧪 TESTING BROWSER DEMO AGENT (PLAYWRIGHT + GEMINI VISION)');
  console.log('============================================================\n');

  const sampleContext = {
    demo_link: 'https://churnshield-demo.vercel.app',
    problemTitle: 'Intelligent Demand & Churn Forecasting Engine',
    problemDesc: 'Predict subscriber churn and SKU inventory demand in real time with interactive charts and analytical form inputs.'
  };

  try {
    const result = await evaluateDemo(sampleContext);

    console.log('\n============================================================');
    console.log('📊 BROWSER DEMO EVALUATION RESULT');
    console.log('============================================================');
    console.log('• Demo Loads:               ', result.demo_loads ? 'YES ✅' : 'NO ❌');
    console.log('• Load Time:                ', result.load_time_seconds, 'seconds');
    console.log('• Page Title:               ', result.title);
    console.log('• Final Redirect URL:       ', result.redirect_url);
    console.log('• Demo Functionality Score: ', result.demo_functionality_score, '/ 100');
    console.log('• Screenshots Captured:     ', result.screenshot_urls.length);

    console.log('\n📋 Generated Feature Checklist Grading:');
    result.feature_checklist_json.forEach((item, idx) => {
      console.log(`  ${idx + 1}. [${item.status}] ${item.label}`);
      console.log(`     Note: ${item.note}`);
    });

    console.log('\n🤖 Human Interaction Log:');
    if (result.interactions_log.length > 0) {
      result.interactions_log.forEach((log, idx) => {
        console.log(`  ${idx + 1}. Action: ${log.action} | Note: ${log.note}`);
      });
    } else {
      console.log('  (No interactive form/button elements required interaction)');
    }

    console.log('\n🚨 Detected Browser Signals:');
    if (result.browser_signals.length > 0) {
      result.browser_signals.forEach((sig, idx) => {
        console.log(`  ${idx + 1}. [${sig.type}] ${sig.note}`);
      });
    } else {
      console.log('  (Clean execution - No error signals detected)');
    }

    console.log('\n============================================================');
    console.log('🎉 SUCCESS: BrowserDemoAgent execution test complete!');
    console.log('============================================================\n');
  } catch (err) {
    console.error('❌ BrowserDemoAgent test failed:', err);
    process.exit(1);
  }
}

testBrowserDemoAgent();
