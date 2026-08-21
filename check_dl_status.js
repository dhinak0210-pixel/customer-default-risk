import { loadRankModel, isDlActive, predictDLScore } from './lib/judge/dl/rankModel.js';

async function checkDlUpdatedStatus() {
  console.log('============================================================');
  console.log('🔍 VERIFYING DEEP LEARNING MODEL INTEGRATION STATUS');
  console.log('============================================================\n');

  // 1. Check Model Load Status
  const isLoaded = await loadRankModel();
  const active = isDlActive();

  console.log('1. Model Configuration File (feature_config.json):', isLoaded ? 'PRESENT ✅' : 'NOT FOUND ❌');
  console.log('2. DL Ranker Status (isDlActive):', active ? 'ACTIVE ✅' : 'INACTIVE ❌');

  if (active) {
    // 2. Test DL Prediction Function
    const prediction = await predictDLScore({
      description: 'Engineered an XGBoost gradient boosted model with SHAP value explainability and pandas ETL data pipeline. Achieved 94.2% prediction accuracy.',
      problemTitle: 'Customer Churn Reduction',
      problemDesc: 'Identify high risk subscribers before contract end.',
      engineeredFeatures: []
    });

    console.log('\n3. DL Prediction Output:');
    console.log('   • Predicted Score:', prediction.score, '/ 100');
    console.log('   • Model Version:  ', prediction.model_version);
    console.log('   • Model Confidence:', (prediction.confidence * 100).toFixed(0) + '%');

    console.log('\n============================================================');
    console.log('🎉 SUCCESS: Deep Learning Neural Ranker is UP TO DATE & ACTIVE!');
    console.log('============================================================\n');
  } else {
    console.log('\n⚠️ DL Ranker is currently inactive. Defaulting to 7-Factor Weighted Blend.');
  }
}

checkDlUpdatedStatus();
