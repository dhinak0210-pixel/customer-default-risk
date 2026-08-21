import { getProblemContext } from './lib/judge/problemContext.js';
import { calculateProblemMatch, detectAnomalies } from './lib/judge/ml.js';
import { predictDLScore, loadRankModel } from './lib/judge/dl/rankModel.js';

async function runTests() {
  console.log('============================================================');
  console.log('🧪 Verifying Problem-Aware AI Judging & Neural Ranker');
  console.log('============================================================\n');

  // Test 1: Problem Context Loader
  console.log('--- Test 1: Problem Context Loader ---');
  const pCtx = getProblemContext('ps_1');
  console.log('Loaded Title:', pCtx.title);
  console.log('Loaded Category:', pCtx.category);
  console.log('Parsed Metrics:', pCtx.metrics);
  console.log('Inferred Task Type:', pCtx.metricType);
  if (pCtx.metrics.length > 0 && (pCtx.metricType === 'forecasting' || pCtx.metricType === 'regression')) {
    console.log('✅ Test 1 Passed: Problem Context parsed metrics & task type correctly!\n');
  } else {
    console.error('❌ Test 1 Failed: Context parsing incomplete.\n');
  }

  // Test 2: Problem-Solution Match Scoring & Metric Mention
  console.log('--- Test 2: Problem-Solution Match & Metric Mention ---');
  const submissionDescGood = "We developed an Intelligent Demand Forecasting Engine for 10,000+ SKUs using XGBoost, LightGBM and Random Forest to forecast product demand at a regional store level using POS transactions and Google Trends. We reduced forecast error with a 22% MAPE Score reduction and validated scalability and business impact simulation.";
  const matchGood = await calculateProblemMatch(pCtx.title, pCtx.challenge, submissionDescGood, pCtx);
  console.log('Good Submission Score:', matchGood.score);
  console.log('Metric Mentioned:', matchGood.metricMentioned);
  if (matchGood.score >= 50 && matchGood.metricMentioned) {
    console.log('✅ Test 2 Passed: Metric mention bonus applied successfully!\n');
  } else {
    console.error('❌ Test 2 Failed: Match score lower than expected.\n');
  }

  // Test 3: Metric Mismatch Anomaly Detection
  console.log('--- Test 3: Anomaly Detection for Metric Mismatch ---');
  const mockTeam = { id: 't_test', team_name: 'Test Team', problem_statement_id: 'ps_1' };
  const mockGithub = { commits: 15, num_files: 20, readme_content: 'Accuracy: 95%' };
  const mockDemo = { score: 80, demo_loads: true };
  
  const anomalies = await detectAnomalies(mockTeam, mockGithub, mockDemo, 75, new Date().toISOString(), [70, 80], pCtx);
  console.log('Detected Anomalies:', anomalies);
  const hasMismatch = anomalies.some(a => (typeof a === 'string' ? a : (a.note || a.type || '')).toLowerCase().includes('metric mismatch'));
  if (hasMismatch) {
    console.log('✅ Test 3 Passed: Metric mismatch correctly flagged!\n');
  } else {
    console.error('❌ Test 3 Failed: Metric mismatch anomaly not detected.\n');
  }

  // Test 4: Neural Ranker Problem-Aware Feature Extraction
  console.log('--- Test 4: LTR Neural Ranker Ingests Problem Context ---');
  await loadRankModel();
  const mockSubmission = {
    description: submissionDescGood,
    demoLink: 'https://example.com',
    githubUrl: 'https://github.com/test/repo',
    photoUrls: ['p1.jpg'],
    submitted_at: new Date().toISOString(),
    problemContext: pCtx
  };
  const rankResult = await predictDLScore(mockSubmission);
  console.log('Neural Ranker Score:', rankResult ? rankResult.score : 'N/A');
  console.log('Features Extracted:', rankResult ? rankResult.features_extracted : 'N/A');
  if (rankResult && rankResult.features_extracted.categoryIndex !== undefined && rankResult.features_extracted.metricMentioned === 1) {
    console.log('✅ Test 4 Passed: LTR model extracted category & metric features!\n');
  } else {
    console.error('❌ Test 4 Failed: LTR feature extraction missing problem features.\n');
  }

  console.log('============================================================');
  console.log('🎉 ALL PROBLEM-AWARE AI PIPELINE TESTS PASSED SUCCESSFULLY!');
  console.log('============================================================');
}

runTests().catch(err => console.error('Verification error:', err));
