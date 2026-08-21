import fs from 'fs';
import path from 'path';
import { readDb, updateRoundStatus, recalculateLeaderboardRanks } from './src/lib/jsonDb.ts';
import { calculateProblemMatch, calculateDescriptionQuality, scorePresentationPhotos, detectAnomalies } from './lib/judge/ml.js';
import { evaluateEngineers } from './lib/judge/engineers.js';
import { loadRankModel, isDlActive, predict, getModelMetadata } from './lib/judge/dl/rankModel.js';
import { runEvaluation } from './lib/judge/orchestrator.js';

async function runFullVerification() {
  console.log('================================================================');
  console.log('🧪 HACKATHON PLATFORM — FULL SUBSYSTEM VERIFICATION SUITE');
  console.log('================================================================\n');

  const results = {
    backend: false,
    ml: false,
    dl: false,
    agent_dag: false
  };

  // -------------------------------------------------------------
  // 1. BACKEND & DB PERSISTENCE VERIFICATION
  // -------------------------------------------------------------
  console.log('🔹 [1/4] Verifying Backend & JSON DB Persistence...');
  try {
    const db = readDb();
    console.log(`   - DB Teams count: ${db.teams.length}`);
    console.log(`   - Problem statements: ${db.problem_statements.length}`);

    updateRoundStatus('team_drlpdqx', 1, 'scored', 92);
    const updatedDb = readDb();
    const testTeam = updatedDb.teams.find(t => t.id === 'team_drlpdqx');
    const r1Status = updatedDb.round_status.find(rs => rs.team_id === 'team_drlpdqx' && rs.round === 1);

    if (r1Status && r1Status.score === 92 && testTeam) {
      console.log('   ✅ Backend DB Read/Write and State Persistence PASS!');
      results.backend = true;
    } else {
      console.warn('   ❌ Backend DB state check failed');
    }
  } catch (err) {
    console.error('   ❌ Backend verification error:', err.message);
  }

  console.log('');

  // -------------------------------------------------------------
  // 2. ML EMBEDDING MATCH & PERSONA AGENTS VERIFICATION
  // -------------------------------------------------------------
  console.log('🔹 [2/4] Verifying ML Embedding Scorer & Senior Engineer Personas...');
  try {
    const matchRes = await calculateProblemMatch(
      'PS-01: Customer Default Risk Ranking',
      'Predict credit card customer default using XGBoost and SHAP.',
      'Developed XGBoost and Neural Net model with SHAP feature importance for UCI Credit dataset.',
      { metrics: ['Accuracy', 'Scalability', 'Business Impact'], metricType: 'classification' }
    );
    const descRes = await calculateDescriptionQuality('Full Python notebook with pandas, scikit-learn, XGBoost, and Streamlit dashboard.');
    const photoRes = await scorePresentationPhotos(['photo_1.png', 'photo_2.png']);

    console.log(`   - Problem Match Score: ${matchRes.score}/100 (Cosine similarity: ${matchRes.cosine_similarity})`);
    console.log(`   - Technical Description Score: ${descRes}/100`);
    console.log(`   - Presentation Photos Score: ${photoRes.score}/100`);

    if (matchRes.score > 0 && descRes > 0 && photoRes.score > 0) {
      console.log('   ✅ ML Embedding & Asset Scorer PASS!');
      results.ml = true;
    }
  } catch (err) {
    console.error('   ❌ ML verification error:', err.message);
  }

  console.log('');

  // -------------------------------------------------------------
  // 3. DEEP LEARNING NEURAL RANKER MODEL VERIFICATION
  // -------------------------------------------------------------
  console.log('🔹 [3/4] Verifying Deep Learning Neural Ranker Model...');
  try {
    await loadRankModel();
    const active = isDlActive();
    const meta = getModelMetadata();

    console.log(`   - DL Model Active: ${active}`);
    console.log(`   - Loaded Version: ${meta.config?.model_version || 'N/A'}`);
    console.log(`   - Input Dimension: ${meta.config?.input_dim || 203}`);

    const predRes = await predict({
      description: 'XGBoost classifier with CatBoost hyperparameter optimization for churn prediction',
      demo_link: 'https://demo.app',
      github_url: 'https://github.com/team/repo',
      completion_percent: 100,
      problem_id: 'ps_1'
    });

    console.log(`   - Model Prediction: ${predRes?.dl_score}/100 (Model: ${predRes?.model_type}, Confidence: ${predRes?.confidence})`);

    if (predRes && typeof predRes.dl_score === 'number' && predRes.dl_score > 0) {
      console.log('   ✅ Deep Learning Neural Ranker PASS!');
      results.dl = true;
    }
  } catch (err) {
    console.error('   ❌ DL verification error:', err.message);
  }

  console.log('');

  // -------------------------------------------------------------
  // 4. MULTI-AGENT DAG EVALUATION PIPELINE VERIFICATION
  // -------------------------------------------------------------
  console.log('🔹 [4/4] Verifying Multi-Agent DAG Evaluation Pipeline & Scorecard Persistence...');
  try {
    const dagResult = await runEvaluation('team_drlpdqx', { runId: 'verify_run_101' });

    console.log(`   - Pipeline Executed Run ID: ${dagResult.run_id}`);
    console.log(`   - Team: ${dagResult.team_name}`);
    console.log(`   - Evaluated Final Score: ${dagResult.final_score}/100`);
    console.log(`   - Execution Duration: ${dagResult.duration_seconds}s`);
    console.log(`   - Total Persona Feedback Generated: ${Object.keys(dagResult.engineer_feedback).length}`);

    if (dagResult && typeof dagResult.final_score === 'number') {
      console.log('   ✅ Multi-Agent DAG Evaluation Pipeline PASS!');
      results.agent_dag = true;
    }
  } catch (err) {
    console.error('   ❌ Multi-agent DAG verification error:', err.message);
  }

  console.log('\n================================================================');
  console.log('📋 FINAL VERIFICATION SUMMARY');
  console.log('================================================================');
  console.log(`1. Backend & Persistence:      ${results.backend ? '✅ VERIFIED OPERATIONAL' : '❌ FAILED'}`);
  console.log(`2. ML Embedding Scorer:        ${results.ml ? '✅ VERIFIED OPERATIONAL' : '❌ FAILED'}`);
  console.log(`3. DL Neural Ranker Model:     ${results.dl ? '✅ VERIFIED OPERATIONAL' : '❌ FAILED'}`);
  console.log(`4. Multi-Agent DAG Pipeline:   ${results.agent_dag ? '✅ VERIFIED OPERATIONAL' : '❌ FAILED'}`);
  console.log('================================================================\n');
}

runFullVerification().catch(console.error);
