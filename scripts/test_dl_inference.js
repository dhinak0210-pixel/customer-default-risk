const path = require('path');
const fs = require('fs');

async function runVerification() {
  console.log('===========================================================');
  console.log('  MODEL-AGNOSTIC NEURAL RANKER INFERENCE TEST              ');
  console.log('===========================================================\n');

  // Dynamic import ES module
  const { loadRankModel, isDlActive, predict, getFinalScore, getModelMetadata } = await import('../lib/judge/dl/rankModel.js');

  console.log('Step 1 — Loading Model Assets (loadRankModel)...');
  const loaded = await loadRankModel();
  const active = isDlActive();

  console.log(`   • Model Loaded: ${loaded ? 'YES ✅' : 'NO ❌'}`);
  console.log(`   • DL Active:    ${active ? 'YES ✅' : 'NO ❌'}`);

  const metadata = getModelMetadata();
  if (metadata && metadata.config) {
    console.log('   • Model Path:   ', metadata.config.loaded_from);
    console.log('   • Model Version:', metadata.config.model_version);
    console.log('   • Input Dim:    ', metadata.config.input_dim);
  }

  console.log('\nStep 2 — Testing DL Prediction (predict)...');
  const sampleSubmission = {
    team_id: 't_sample_101',
    description: 'Developed an XGBoost gradient boosted model with SHAP value explainability and pandas ETL data pipeline for customer retention forecasting. Achieved 94.2% accuracy and 0.89 AUC.',
    demo_link: 'https://demo.customer-churn-analysis.vercel.app',
    github_url: 'https://github.com/team-alpha/customer-churn-ml',
    completion_percent: 100,
    problem_id: 'ps_1'
  };

  const dlResult = await predict(sampleSubmission);
  if (dlResult) {
    console.log('   • Predicted DL Score:  ', dlResult.dl_score, '/ 100');
    console.log('   • Raw Model Output:    ', dlResult.raw_prediction);
    console.log('   • Model Type:          ', dlResult.model_type);
    console.log('   • Confidence:          ', (dlResult.confidence * 100).toFixed(0) + '%');
  } else {
    console.log('   ⚠️ Predict returned null (Model missing or fallback active)');
  }

  console.log('\nStep 3 — Testing Hybrid Weighted Score Blending (getFinalScore)...');
  const weightedScore = 82.0;
  const blendResult = await getFinalScore(sampleSubmission, null, weightedScore);

  console.log('   • Weighted Input Score: ', blendResult.weightedScore, '/ 100');
  console.log('   • DL Score:             ', blendResult.dlScore !== null ? `${blendResult.dlScore} / 100` : 'N/A');
  console.log('   • Blend Factor:         ', blendResult.blendFactor);
  console.log('   • Final Blended Score:  ', blendResult.finalScore, '/ 100');
  console.log('   • Score Source:         ', blendResult.scoreSource.toUpperCase());

  console.log('\n===========================================================');
  console.log('  SUPABASE BUCKET UPLOAD INSTRUCTIONS                       ');
  console.log('===========================================================');
  console.log('To host model files in Supabase Storage:');
  console.log('1. Create a public storage bucket named: dl-model');
  console.log('2. Upload the following files into the dl-model bucket:');
  console.log('   - feature_config.json');
  console.log('   - rank_model.keras (or ranking_model.pkl)');
  console.log('   - scaler.pkl');
  console.log('   - text_vectorizer.pkl');
  console.log('3. Open the Admin Console at /admin/dl to adjust blendFactor or toggle DL scoring.\n');
}

runVerification().catch(console.error);
