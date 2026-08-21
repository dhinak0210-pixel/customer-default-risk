'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface GoldBenchmark {
  id: string;
  team_name: string;
  problem_title: string;
  category: string;
  gold_score: number;
  r1_gold: number;
  r2_gold: number;
  r3_gold: number;
  explanation: string;
  judge_submitted: boolean;
  judge_score: number | null;
  r1_judge: number | null;
  r2_judge: number | null;
  r3_judge: number | null;
  difference: number | null;
}

export default function JudgeCalibrationPage() {
  const [loading, setLoading] = useState(true);
  const [benchmarks, setBenchmarks] = useState<GoldBenchmark[]>([]);
  const [judgeInfo, setJudgeInfo] = useState<{ id?: string; name?: string; email?: string; calibrated?: boolean }>({});
  const [correlation, setCorrelation] = useState(0);

  // Selected Benchmark State
  const [selectedBenchmark, setSelectedBenchmark] = useState<GoldBenchmark | null>(null);
  const [r1Score, setR1Score] = useState(75);
  const [r2Score, setR2Score] = useState(80);
  const [r3Score, setR3Score] = useState(85);
  const [submitting, setSubmitting] = useState(false);

  const fetchCalibrationData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/judging/calibration?email=judge.sarah@hackathon.org');
      const data = await res.json();
      if (data.success) {
        setBenchmarks(data.benchmarks);
        setJudgeInfo(data.judge);
        setCorrelation(data.agreement_correlation || 0);
        if (data.benchmarks.length > 0 && !selectedBenchmark) {
          setSelectedBenchmark(data.benchmarks[0]);
          setR1Score(data.benchmarks[0].r1_judge || 75);
          setR2Score(data.benchmarks[0].r2_judge || 80);
          setR3Score(data.benchmarks[0].r3_judge || 85);
        }
      }
    } catch (e) {
      console.error('Failed to load calibration benchmarks:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalibrationData();
  }, []);

  const handleSubmitCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBenchmark) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/judging/calibration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          judge_email: judgeInfo.email || 'judge.sarah@hackathon.org',
          gold_team_id: selectedBenchmark.id,
          r1_score: r1Score,
          r2_score: r2Score,
          r3_score: r3Score
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Submitted calibration score for benchmark '${selectedBenchmark.team_name}'!`);
        fetchCalibrationData();
      }
    } catch (err) {
      console.error('Submit calibration error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const calculatedJudgeFinal = Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
              <Link href="/admin/judging/label" className="hover:underline">Judging Workspace</Link>
              <span>/</span>
              <span className="text-slate-400">Judge Calibration</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              🎯 Pre-Event Judge Calibration Suite
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Score pre-labeled &quot;Gold Benchmark&quot; teams to verify inter-judge agreement before unlocking live team labeling.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className={`px-4 py-2 rounded-lg text-xs font-mono font-bold ${judgeInfo.calibrated ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
              {judgeInfo.calibrated ? 'Calibration Status: PASSED ✅' : 'Calibration Status: PENDING ⚠️'}
            </span>
          </div>
        </div>

        {/* Correlation Index Banner */}
        <div className="mt-6 p-4 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-200 text-sm font-medium flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">📊</span>
            <div>
              <span className="font-bold text-purple-100">Inter-Judge Agreement Index (Kendall τ / Pearson r):</span> <span className="font-bold text-cyan-300">{correlation}</span> (Threshold for calibration pass: &ge; 0.75)
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Gold Benchmark Selector */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-md space-y-2">
          <h2 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider px-2 mb-3">Gold Benchmark Teams ({benchmarks.length})</h2>

          {benchmarks.map((b) => (
            <button
              key={b.id}
              onClick={() => {
                setSelectedBenchmark(b);
                setR1Score(b.r1_judge || 75);
                setR2Score(b.r2_judge || 80);
                setR3Score(b.r3_judge || 85);
              }}
              className={`w-full text-left p-3 rounded-xl border transition ${selectedBenchmark?.id === b.id ? 'bg-purple-950/60 border-purple-500 text-white shadow-lg' : 'bg-slate-950/40 border-slate-800 text-slate-300 hover:bg-slate-800/40'}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">{b.team_name}</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${b.judge_submitted ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {b.judge_submitted ? `Score: ${b.judge_score}` : 'Pending'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">{b.category}</div>
            </button>
          ))}
        </div>

        {/* Right: Calibration Form Workspace */}
        {selectedBenchmark ? (
          <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">{selectedBenchmark.team_name}</h2>
                <span className="text-xs font-mono text-purple-400">{selectedBenchmark.category}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Challenge: {selectedBenchmark.problem_title}</p>
            </div>

            <form onSubmit={handleSubmitCalibration} className="space-y-6">
              {/* Sliders Grid */}
              <div className="space-y-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <label className="text-xs font-mono text-slate-300 flex justify-between">
                    <span>Round 1 Score</span>
                    <span className="text-cyan-400 font-bold">{r1Score} pts</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={r1Score}
                    onChange={(e) => setR1Score(Number(e.target.value))}
                    className="w-full mt-2 accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 flex justify-between">
                    <span>Round 2 Score</span>
                    <span className="text-indigo-400 font-bold">{r2Score} pts</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={r2Score}
                    onChange={(e) => setR2Score(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-400 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 flex justify-between">
                    <span>Round 3 Score</span>
                    <span className="text-purple-400 font-bold">{r3Score} pts</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={r3Score}
                    onChange={(e) => setR3Score(Number(e.target.value))}
                    className="w-full mt-2 accent-purple-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Calculated Score & Ground Truth Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30">
                  <div className="text-xs font-mono text-indigo-300">Your Calculated Score:</div>
                  <div className="text-3xl font-extrabold text-white">{calculatedJudgeFinal} pts</div>
                </div>

                {selectedBenchmark.judge_submitted && (
                  <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/30">
                    <div className="text-xs font-mono text-purple-300">Gold Benchmark Score:</div>
                    <div className="text-3xl font-extrabold text-amber-400">{selectedBenchmark.gold_score} pts</div>
                    <div className="text-[10px] text-slate-400 mt-1">Difference: {selectedBenchmark.difference} pts</div>
                  </div>
                )}
              </div>

              {selectedBenchmark.judge_submitted && (
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                  <span className="font-bold text-amber-300">Ground-Truth Lead Judge Explanation:</span>
                  <p className="text-slate-300 mt-1">{selectedBenchmark.explanation}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold rounded-xl text-xs transition disabled:opacity-50 shadow-lg"
              >
                {submitting ? 'Submitting Calibration Score...' : '🎯 Submit Calibration Score'}
              </button>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-12 text-center text-slate-500">
            Select a gold benchmark team from the left to calibrate your scoring.
          </div>
        )}
      </div>
    </div>
  );
}
