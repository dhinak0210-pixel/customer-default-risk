'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface JudgeProgress {
  id: string;
  name: string;
  email: string;
  role: string;
  domain_specialty: string;
  active: boolean;
  calibrated: boolean;
  assigned_count: number;
  labeled_count: number;
  progress_pct: number;
}

export default function AdminJudgesPage() {
  const [loading, setLoading] = useState(true);
  const [judges, setJudges] = useState<JudgeProgress[]>([]);
  const [totalTeams, setTotalTeams] = useState(100);

  // New Judge Form State
  const [newJudgeName, setNewJudgeName] = useState('');
  const [newJudgeEmail, setNewJudgeEmail] = useState('');
  const [newJudgeSpecialty, setNewJudgeSpecialty] = useState('Finance');
  const [creating, setCreating] = useState(false);

  const fetchJudges = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/judges');
      const data = await res.json();
      if (data.success) {
        setJudges(data.judges);
        setTotalTeams(data.total_teams || 100);
      }
    } catch (e) {
      console.error('Failed to load judges:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJudges();
  }, []);

  const handleCreateJudge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJudgeName || !newJudgeEmail) return;

    setCreating(true);
    try {
      const res = await fetch('/api/admin/judges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_judge',
          name: newJudgeName,
          email: newJudgeEmail,
          domain_specialty: newJudgeSpecialty
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Judge '${newJudgeName}' created successfully!`);
        setNewJudgeName('');
        setNewJudgeEmail('');
        fetchJudges();
      }
    } catch (err) {
      console.error('Create judge error:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (judgeId: string) => {
    try {
      const res = await fetch('/api/admin/judges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_active', judge_id: judgeId })
      });
      const data = await res.json();
      if (data.success) {
        fetchJudges();
      }
    } catch (err) {
      console.error('Toggle active error:', err);
    }
  };

  const handleAutoDistribute = async () => {
    if (!confirm('Are you sure you want to re-distribute all teams evenly across active judges?')) return;

    try {
      const res = await fetch('/api/admin/judges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auto_distribute' })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchJudges();
      }
    } catch (err) {
      console.error('Auto distribute error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
              <Link href="/admin/dashboard" className="hover:underline">Admin Panel</Link>
              <span>/</span>
              <span className="text-slate-400">Judge Management</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              👩‍⚖️ Human Judge Management & Team Assignment
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Create judge accounts, manage domain specialties, auto-distribute teams, and monitor labeling progress.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleAutoDistribute}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-semibold text-white transition flex items-center gap-2 shadow-lg"
            >
              🎲 Auto-Distribute Teams Evenly
            </button>
            <Link
              href="/admin/judging"
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200 transition"
            >
              📊 Active Learning Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Create Judge Form */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md h-fit">
          <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
            <span>➕ Register New Human Judge</span>
          </h2>

          <form onSubmit={handleCreateJudge} className="space-y-4">
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newJudgeName}
                onChange={(e) => setNewJudgeName(e.target.value)}
                placeholder="e.g. Dr. Aris Vance"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={newJudgeEmail}
                onChange={(e) => setNewJudgeEmail(e.target.value)}
                placeholder="judge.name@hackathon.org"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">Domain Specialty</label>
              <select
                value={newJudgeSpecialty}
                onChange={(e) => setNewJudgeSpecialty(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="Finance">Finance & Telecom</option>
                <option value="Healthcare">Healthcare & BioTech</option>
                <option value="Supply Chain">Supply Chain & Logistics</option>
                <option value="E-commerce">E-commerce & Marketing</option>
                <option value="General">General Data Analytics</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 shadow-lg"
            >
              {creating ? 'Creating Account...' : '✨ Create Judge Account'}
            </button>
          </form>
        </div>

        {/* Judge Roster & Progress Table */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md">
          <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center justify-between">
            <span>📋 Judge Roster & Assignment Progress</span>
            <span className="text-xs font-mono text-slate-400">{judges.length} Active Judges</span>
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/80 text-slate-300 uppercase font-mono border-b border-slate-700">
                <tr>
                  <th className="p-3">Judge Name</th>
                  <th className="p-3">Domain Specialty</th>
                  <th className="p-3">Calibrated</th>
                  <th className="p-3">Assigned / Labeled</th>
                  <th className="p-3">Progress</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {judges.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-800/30 transition">
                    <td className="p-3 font-semibold text-slate-200">
                      <div>{j.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{j.email}</div>
                    </td>

                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {j.domain_specialty}
                      </span>
                    </td>

                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${j.calibrated ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {j.calibrated ? 'Calibrated ✅' : 'Pending Calibration'}
                      </span>
                    </td>

                    <td className="p-3 font-mono font-bold text-cyan-400">
                      {j.labeled_count} / {j.assigned_count} teams
                    </td>

                    <td className="p-3">
                      <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-cyan-400 to-indigo-500 h-full"
                          style={{ width: `${j.progress_pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">{j.progress_pct}%</div>
                    </td>

                    <td className="p-3">
                      <button
                        onClick={() => handleToggleActive(j.id)}
                        className={`px-2.5 py-1 rounded text-[10px] font-semibold transition ${j.active ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'}`}
                      >
                        {j.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
