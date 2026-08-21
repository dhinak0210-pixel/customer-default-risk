'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface AssignedTeam {
  team_id: string;
  team_name: string;
  leader_email: string;
  status: 'pending' | 'labeled';
  human_final: number | null;
  r1_human: number | null;
  r2_human: number | null;
  r3_human: number | null;
  submissions_count: number;
  has_demo: boolean;
  has_github: boolean;
}

export default function JudgeLabelingWorkspacePage() {
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<AssignedTeam[]>([]);
  const [judgeInfo, setJudgeInfo] = useState<{ id?: string; name?: string; email?: string; calibrated?: boolean }>({});
  const [assignedCount, setAssignedCount] = useState(0);
  const [labeledCount, setLabeledCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  // Selected Team Scoring State
  const [selectedTeam, setSelectedTeam] = useState<AssignedTeam | null>(null);
  const [r1Score, setR1Score] = useState(75);
  const [r2Score, setR2Score] = useState(80);
  const [r3Score, setR3Score] = useState(85);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAssignedTeams = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/judging/label?email=judge.david@hackathon.org');
      const data = await res.json();
      if (data.success) {
        setTeams(data.teams);
        setJudgeInfo(data.judge);
        setAssignedCount(data.assigned_count);
        setLabeledCount(data.labeled_count);
        setPendingCount(data.pending_count);
        if (data.teams.length > 0 && !selectedTeam) {
          setSelectedTeam(data.teams[0]);
          setR1Score(data.teams[0].r1_human || 75);
          setR2Score(data.teams[0].r2_human || 80);
          setR3Score(data.teams[0].r3_human || 85);
        }
      }
    } catch (e) {
      console.error('Failed to load assigned teams:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedTeams();
  }, []);

  const handleSelectTeam = (team: AssignedTeam) => {
    setSelectedTeam(team);
    setR1Score(team.r1_human || 75);
    setR2Score(team.r2_human || 80);
    setR3Score(team.r3_human || 85);
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/judging/label', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          judge_email: judgeInfo.email || 'judge.david@hackathon.org',
          team_id: selectedTeam.team_id,
          r1_score: r1Score,
          r2_score: r2Score,
          r3_score: r3Score,
          notes
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Submitted human label for ${selectedTeam.team_name}!`);
        fetchAssignedTeams();
      }
    } catch (err) {
      console.error('Submit label error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const calculatedFinal = Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
              <Link href="/admin/judging" className="hover:underline">Judging Dashboard</Link>
              <span>/</span>
              <span className="text-slate-400">Labeling Workspace</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              ✍️ Human Judge Labeling Workspace
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Logged in as <span className="text-cyan-300 font-bold">{judgeInfo.name || 'Human Judge'}</span> ({judgeInfo.email})
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/admin/judging/instructions"
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200 transition"
            >
              📖 View Rubric Instructions
            </Link>
            <Link
              href="/admin/judging/calibration"
              className="px-4 py-2 bg-purple-600/30 border border-purple-500/40 text-purple-200 hover:bg-purple-600/50 rounded-lg text-xs font-semibold transition"
            >
              🎯 Gold Benchmark Calibration
            </Link>
          </div>
        </div>

        {/* Assigned Counter Banner */}
        <div className="mt-6 p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 text-sm font-medium flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">📌</span>
            <div>
              <span className="font-bold text-indigo-100">Assigned Teams Status:</span> You have <span className="font-bold text-cyan-300">{assignedCount} teams</span> assigned to label. Currently <span className="font-bold text-emerald-400">{labeledCount} labeled</span>, <span className="font-bold text-amber-400">{pendingCount} pending</span>.
            </div>
          </div>

          <span className={`px-3 py-1 text-xs rounded-full font-mono ${judgeInfo.calibrated ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
            {judgeInfo.calibrated ? 'Calibrated Judge ✅' : 'Pending Calibration ⚠️'}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Assigned Team List Selector */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-md space-y-2 max-h-[700px] overflow-y-auto">
          <h2 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider px-2 mb-3">Your Assigned Teams ({teams.length})</h2>

          {teams.map((t) => (
            <button
              key={t.team_id}
              onClick={() => handleSelectTeam(t)}
              className={`w-full text-left p-3 rounded-xl border transition ${selectedTeam?.team_id === t.team_id ? 'bg-indigo-950/60 border-indigo-500 text-white shadow-lg' : 'bg-slate-950/40 border-slate-800 text-slate-300 hover:bg-slate-800/40'}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">{t.team_name}</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${t.status === 'labeled' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {t.status === 'labeled' ? `Labeled (${t.human_final} pts)` : 'Pending'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">{t.team_id}</div>
            </button>
          ))}
        </div>

        {/* Right: Scoring Form Workspace */}
        {selectedTeam ? (
          <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">{selectedTeam.team_name}</h2>
                <span className="text-xs font-mono text-cyan-400">{selectedTeam.team_id}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Leader Email: {selectedTeam.leader_email}</p>
            </div>

            <form onSubmit={handleSubmitScore} className="space-y-6">
              {/* Sliders Grid */}
              <div className="space-y-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <label className="text-xs font-mono text-slate-300 flex justify-between">
                    <span>Round 1: Idea Presentation (20% Weight)</span>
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
                    <span>Round 2: Progress Review (30% Weight)</span>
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
                    <span>Round 3: Final Output (50% Weight)</span>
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

              {/* Calculated Final Score */}
              <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-indigo-300">Calculated Weighted Final Score:</div>
                  <div className="text-3xl font-extrabold text-white">{calculatedFinal} pts</div>
                </div>
                <div className="text-xs text-indigo-300 font-mono">0.20·R1 + 0.30·R2 + 0.50·R3</div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Judge Comments & Feedback</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide qualitative feedback on data pipeline rigor, ML model selection, and execution stability..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold rounded-xl text-xs transition disabled:opacity-50 shadow-lg"
              >
                {submitting ? 'Submitting Score...' : '✅ Save Human Score Label'}
              </button>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-12 text-center text-slate-500">
            Select a team from the assigned list on the left to start labeling.
          </div>
        )}
      </div>
    </div>
  );
}
