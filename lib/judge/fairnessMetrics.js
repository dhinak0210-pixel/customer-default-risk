/**
 * Statistical Alignment & Fairness Metrics Engine
 * Computes agreement metrics between human ground truth and AI agent judge scores.
 */

// 1. Mean Absolute Error (MAE)
export function computeMAE(humanScores, agentScores) {
  if (!humanScores.length || humanScores.length !== agentScores.length) return 0;
  const sum = humanScores.reduce((acc, h, i) => acc + Math.abs(agentScores[i] - h), 0);
  return Number((sum / humanScores.length).toFixed(2));
}

// 2. Root Mean Squared Error (RMSE)
export function computeRMSE(humanScores, agentScores) {
  if (!humanScores.length || humanScores.length !== agentScores.length) return 0;
  const sumSq = humanScores.reduce((acc, h, i) => acc + Math.pow(agentScores[i] - h, 2), 0);
  return Number(Math.sqrt(sumSq / humanScores.length).toFixed(2));
}

// 3. Signed Bias = mean(agent - human)
export function computeSignedBias(humanScores, agentScores) {
  if (!humanScores.length || humanScores.length !== agentScores.length) return 0;
  const diffSum = humanScores.reduce((acc, h, i) => acc + (agentScores[i] - h), 0);
  return Number((diffSum / humanScores.length).toFixed(2));
}

// 4. Pearson Correlation (r)
export function pearsonCorrelation(x, y) {
  const n = x.length;
  if (n <= 1) return 0;

  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denominator = Math.sqrt(denX * denY);
  if (denominator === 0) return 0;
  return Number((num / denominator).toFixed(3));
}

// Helper: Calculate Ranks
function getRanks(arr) {
  const sorted = arr.map((val, idx) => ({ val, idx })).sort((a, b) => a.val - b.val);
  const ranks = new Array(arr.length);
  for (let i = 0; i < sorted.length; i++) {
    ranks[sorted[i].idx] = i + 1;
  }
  return ranks;
}

// 5. Spearman Rank Correlation (rho)
export function spearmanCorrelation(x, y) {
  const n = x.length;
  if (n <= 1) return 0;
  const rankX = getRanks(x);
  const rankY = getRanks(y);
  return pearsonCorrelation(rankX, rankY);
}

// 6. Kendall's Tau (tau) - Concordant vs Discordant Pairs
export function kendallTau(x, y) {
  const n = x.length;
  if (n <= 1) return 0;

  let concordant = 0;
  let discordant = 0;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = x[i] - x[j];
      const dy = y[i] - y[j];
      const prod = dx * dy;
      if (prod > 0) concordant++;
      else if (prod < 0) discordant++;
    }
  }

  const totalPairs = (n * (n - 1)) / 2;
  if (totalPairs === 0) return 0;
  return Number(((concordant - discordant) / totalPairs).toFixed(3));
}

// 7. Practical Agreement Thresholds (% within ±5 and ±10)
export function computePracticalAgreement(humanScores, agentScores) {
  if (!humanScores.length || humanScores.length !== agentScores.length) {
    return { within5: 0, within10: 0, within15: 0 };
  }

  let count5 = 0;
  let count10 = 0;
  let count15 = 0;
  const n = humanScores.length;

  for (let i = 0; i < n; i++) {
    const diff = Math.abs(agentScores[i] - humanScores[i]);
    if (diff <= 5) count5++;
    if (diff <= 10) count10++;
    if (diff <= 15) count15++;
  }

  return {
    within5: Number(((count5 / n) * 100).toFixed(1)),
    within10: Number(((count10 / n) * 100).toFixed(1)),
    within15: Number(((count15 / n) * 100).toFixed(1))
  };
}

// 8. Grid Search Weight Optimizer
export function suggestOptimalWeights(pairs) {
  // pairs = [{ r1, r2, r3, human_final }]
  if (!pairs || !pairs.length) {
    return { r1_weight: 20, r2_weight: 30, r3_weight: 50, mae: 0 };
  }

  let bestMae = Infinity;
  let bestWeights = { r1: 20, r2: 30, r3: 50 };

  // Grid search: r1 from 10 to 40 step 5, r2 from 20 to 50 step 5, r3 = 100 - r1 - r2
  for (let w1 = 10; w1 <= 40; w1 += 5) {
    for (let w2 = 20; w2 <= 50; w2 += 5) {
      const w3 = 100 - w1 - w2;
      if (w3 < 20 || w3 > 70) continue;

      let currentMae = 0;
      for (const p of pairs) {
        const simAgentScore = (w1 / 100) * (p.r1 || 70) + (w2 / 100) * (p.r2 || 70) + (w3 / 100) * (p.r3 || 70);
        currentMae += Math.abs(simAgentScore - p.human_final);
      }
      currentMae /= pairs.length;

      if (currentMae < bestMae) {
        bestMae = currentMae;
        bestWeights = { r1: w1, r2: w2, r3: w3 };
      }
    }
  }

  return {
    r1_weight: bestWeights.r1,
    r2_weight: bestWeights.r2,
    r3_weight: bestWeights.r3,
    mae: Number(bestMae.toFixed(2))
  };
}

// 9. Full Fairness Assessment Summary
export function calculateFullFairnessReport(pairs) {
  if (!pairs || !pairs.length) {
    return {
      total_teams: 0,
      mae: 0,
      rmse: 0,
      signed_bias: 0,
      pearson_r: 0,
      spearman_rho: 0,
      kendall_tau: 0,
      practical_agreement: { within5: 0, within10: 0, within15: 0 },
      summary_text: "No paired human vs. agent evaluation data available."
    };
  }

  const human = pairs.map(p => p.human_final);
  const agent = pairs.map(p => p.agent_final);

  const mae = computeMAE(human, agent);
  const rmse = computeRMSE(human, agent);
  const bias = computeSignedBias(human, agent);
  const pR = pearsonCorrelation(human, agent);
  const sRho = spearmanCorrelation(human, agent);
  const kTau = kendallTau(human, agent);
  const agreement = computePracticalAgreement(human, agent);

  const biasDesc = bias > 1.5 ? `+${bias} on average (generous)` : (bias < -1.5 ? `${bias} on average (strict)` : `+${bias} (well-calibrated)`);

  const summary = `Agent agrees with human within ±10 on ${agreement.within10}% of teams; agent bias is ${biasDesc}; Spearman rank correlation = ${sRho}.`;

  return {
    total_teams: pairs.length,
    mae,
    rmse,
    signed_bias: bias,
    pearson_r: pR,
    spearman_rho: sRho,
    kendall_tau: kTau,
    practical_agreement: agreement,
    summary_text: summary
  };
}
