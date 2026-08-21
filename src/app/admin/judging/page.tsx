'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface ActiveLearningTarget {
  labeled_count: number;
  goal: number;
  progress_pct: number;
  score_bands: {
    low: number; // 0-50
    mid: number; // 50-75
    high: number; // 75-100
  };
  recommended_teams: Array<{
    team_id: string;
    team_name: string;
    reason: string;
    disagreement_pts: number;
    priority: 'High' | 'Medium';
  }>;
}

export default function AdminJudgingDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ActiveLearningTarget | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await fetch('/api/admin/fairness?sample=all');
        const result = await res.json();
        if (result.success) {
          const teams = result.teams || [];
          const labeled = teams.filter((t: any) => t.human_final !== null);
          const low = labeled.filter((t: any) => t.human_final < 50).length;
          const mid = labeled.filter((t: any) => t.human_final >= 50 && t.human_final < 75).length;
          const high = labeled.filter((t: any) => t.human_final >= 75).length;

          const anomalies = teams.filter((t: any) => t.needs_review).slice(0, 5).map((t: any) => ({
            team_id: t.team_id,
            team_name: t.team_name,
            reason: `High Agent Disagreement (${t.difference > 0 ? '+' : ''}${t.difference} pts)`,
            disagreement_pts: Math.abs(t.difference),
            priority: 'High' as const
          }));

          setData({
            labeled_count: labeled.length,
            goal: 50,
            progress_pct: Number(((labeled.length / 50) * 100).toFixed(1)),
            score_bands: { low, mid, high },
            recommended_teams: anomalies
          });
        }
      } catch (e) {
        console.error('Failed to load active learning dashboard:', e);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
              <Link href="/admin/dashboard" className="hover:underline">Admin Panel</Link>
              <span>/</span>
              <span className="text-slate-400">Judging Dashboard</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              🎯 Labeling Target & Active Learning Dashboard
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Track progress toward the 50-team DL training dataset target, monitor score band spread, and view active-learning priority queues.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/admin/judges"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white transition"
            >
              👩‍⚖️ Manage Judges & Assignments
            </Link>
            <Link
              href="/admin/judging/label"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-xs font-semibold text-white transition"
            >
              ✍️ Open Judge Labeling Workspace
            </Link>
          </div>
        </div>
      </div>

      {data && (
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Goal Progress Banner */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md">
            <div className="flex justify-between items-center mb-2 font-mono text-xs">
              <span className="text-slate-300 font-bold">Deep Learning Model Data Goal</span>
              <span className="text-cyan-400 font-bold">{data.labeled_count} / {data.goal} Teams Labeled ({data.progress_pct}%)</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500 h-full transition-all duration-500"
                style={{ width: `${Math.min(100, data.progress_pct)}%` }}
              />
            </div>
          </div>

          {/* Score Band Spread Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl backdrop-blur-md">
              <div className="text-xs text-slate-400 font-mono">Low Score Band (0–50 pts)</div>
              <div className="text-3xl font-bold text-rose-400 mt-2">{data.score_bands.low} Teams</div>
              <p className="text-[11px] text-slate-500 mt-2">Ensures DL model sees weak/failed implementations.</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl backdrop-blur-md">
              <div className="text-xs text-slate-400 font-mono">Mid Score Band (50–75 pts)</div>
              <div className="text-3xl font-bold text-amber-400 mt-2">{data.score_bands.mid} Teams</div>
              <p className="text-[11px] text-slate-500 mt-2">Teaches fine-grained discrimination on average submissions.</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-xl backdrop-blur-md">
              <div className="text-xs text-slate-400 font-mono">High Score Band (75–100 pts)</div>
              <div className="text-3xl font-bold text-emerald-400 mt-2">{data.score_bands.high} Teams</div>
              <p className="text-[11px] text-slate-500 mt-2">Calibrates top-tier winner selection accuracy.</p>
            </div>
          </div>

          {/* Active Learning Recommendations */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <span>🔥 Active Learning Recommended Teams to Label Next</span>
            </h2>

            <div className="divide-y divide-slate-800">
              {data.recommended_teams.map((item) => (
                <div key={item.team_id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-200 text-sm">{item.team_name}</div>
                    <div className="text-xs text-amber-400 font-mono mt-0.5">{item.reason}</div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="px-2.5 py-1 rounded text-[10px] font-bold font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      Priority: {item.priority}
                    </span>
                    <Link
                      href="/admin/judging/label"
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg font-semibold transition"
                    >
                      Label Team
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
