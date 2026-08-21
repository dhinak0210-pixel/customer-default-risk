'use client';

import React from 'react';
import Link from 'next/link';

export default function JudgeInstructionsPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto mb-8">
        <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
          <Link href="/admin/judging/label" className="hover:underline">Judging Workspace</Link>
          <span>/</span>
          <span className="text-slate-400">Rubric Instructions</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
          📖 Human Judge Rubric Instructions & Calibration Guide
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Standardized scoring guidelines to maintain high inter-judge reliability and calibrate ground-truth labels for the Deep Learning ranking engine.
        </p>
      </div>

      <div className="max-w-5xl mx-auto space-y-8">
        {/* Scoring Scale */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
            <span>🎯 Score Calibration Scale (0–100 Integer Range)</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30">
              <div className="font-bold text-rose-400 text-sm">0 – 50 pts</div>
              <div className="font-semibold text-slate-200 mt-1">Incomplete / Broken</div>
              <p className="text-slate-400 text-[11px] mt-1">Fails basic execution, missing core data preprocessing, or broken repo links.</p>
            </div>

            <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30">
              <div className="font-bold text-amber-400 text-sm">50 – 70 pts</div>
              <div className="font-semibold text-slate-200 mt-1">Average / Functional</div>
              <p className="text-slate-400 text-[11px] mt-1">Standard baseline models (e.g. basic Logistic Regression), functional code with minimal validation.</p>
            </div>

            <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30">
              <div className="font-bold text-indigo-400 text-sm">70 – 85 pts</div>
              <div className="font-semibold text-slate-200 mt-1">Strong / Well-Engineered</div>
              <p className="text-slate-400 text-[11px] mt-1">Proper cross-validation, feature engineering, hyperparameter tuning, and clear presentation.</p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
              <div className="font-bold text-emerald-400 text-sm">85 – 100 pts</div>
              <div className="font-semibold text-slate-200 mt-1">Exceptional / Production-Ready</div>
              <p className="text-slate-400 text-[11px] mt-1">State-of-the-art architectures, SHAP explainability, real-time API deployment, and robust telemetry.</p>
            </div>
          </div>
        </div>

        {/* 3-Round Rubric Breakdown */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
          <h2 className="text-lg font-bold text-slate-100 mb-2">📋 3-Round Evaluation Rubric Breakdown</h2>

          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-bold text-cyan-400">Round 1: Idea Presentation (20% Weight)</span>
              <p className="text-slate-300">Evaluate clarity of problem understanding, proposed ML/statistical approach, 24-hour execution plan, and dataset feasibility.</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-bold text-indigo-400">Round 2: Progress Review (30% Weight)</span>
              <p className="text-slate-300">Assess completion % realism, progress completed so far, feature engineering depth, and blocker mitigation strategies.</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="font-bold text-purple-400">Round 3: Final Output (50% Weight)</span>
              <p className="text-slate-300">Grade GitHub repo code quality, model evaluation metrics, live demo execution stability, and business insights generated.</p>
            </div>
          </div>
        </div>

        {/* Key Golden Rules */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-3 text-xs">
          <h2 className="text-lg font-bold text-slate-100">💡 Critical Judging Rules</h2>
          <ul className="list-disc list-inside text-slate-300 space-y-2">
            <li><strong className="text-purple-300">No-Demo Rule (Mode C)</strong>: A missing live demo URL is NOT automatically penalized unless the team explicitly claimed a live link that is broken (404/500).</li>
            <li><strong className="text-cyan-300">Substance Over Verbosity</strong>: A concise, mathematically sound submission beats a long, vague description.</li>
            <li><strong className="text-emerald-300">Final Confirmation</strong>: Once confident in your score, save the label to update judge progress.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
