'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, Sliders, Play, Trophy, Sparkles, CheckCircle2, AlertTriangle, RefreshCw, Clock, Calendar, Lock, Unlock, RotateCcw, Edit2, ShieldAlert } from 'lucide-react';

export default function AdminRoundsPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('dhina7250@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [settings, setSettings] = useState<any>(null);
  const [scheduleState, setScheduleState] = useState<any>(null);
  const [matrix, setMatrix] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [evaluatingTeamId, setEvaluatingTeamId] = useState<string | null>(null);
  const [evaluatingAll, setEvaluatingAll] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Schedule Shift State
  const [startDateInput, setStartDateInput] = useState<string>('2026-08-15T08:00');
  const [r1OpenAt, setR1OpenAt] = useState<string>('');
  const [r1CloseAt, setR1CloseAt] = useState<string>('');
  const [r2OpenAt, setR2OpenAt] = useState<string>('');
  const [r2CloseAt, setR2CloseAt] = useState<string>('');
  const [r3OpenAt, setR3OpenAt] = useState<string>('');
  const [r3CloseAt, setR3CloseAt] = useState<string>('');

  // Per-Team Override Modal
  const [overrideModal, setOverrideModal] = useState<{
    open: boolean;
    teamId: string;
    teamName: string;
    round: number;
    action: 'reopen' | 'force_score';
    forceScore: number;
  }>({ open: false, teamId: '', teamName: '', round: 1, action: 'reopen', forceScore: 85 });

  useEffect(() => {
    const adminStored = localStorage.getItem('hackathon_admin');
    if (adminStored) {
      try {
        const parsed = JSON.parse(adminStored);
        if (parsed.is_admin === true || parsed.email === 'dhina7250@gmail.com') {
          setIsAdmin(true);
          fetchMatrix();
          return;
        }
      } catch (e) {}
    }
    const teamStored = localStorage.getItem('hackathon_team');
    if (teamStored) {
      try {
        const parsed = JSON.parse(teamStored);
        if (parsed.is_admin === true || parsed.leader_email === 'dhina7250@gmail.com') {
          setIsAdmin(true);
          fetchMatrix();
          return;
        }
      } catch (e) {}
    }
    setLoading(false);
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_name: 'Dhina',
          leader_email: adminEmailInput,
          password: adminPasswordInput
        })
      });

      const data = await res.json();
      if (!res.ok || (!data.is_admin && data.team?.leader_email !== 'dhina7250@gmail.com')) {
        setAuthError(data.error || 'Access Denied: Invalid admin credentials.');
      } else {
        localStorage.setItem('hackathon_admin', JSON.stringify({
          email: adminEmailInput,
          is_admin: true,
          authenticated_at: new Date().toISOString()
        }));
        setIsAdmin(true);
        fetchMatrix();
      }
    } catch (err: any) {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchMatrix = async () => {
    try {
      const res = await fetch('/api/admin/rounds');
      const data = await res.json();
      if (data.settings) {
        setSettings(data.settings);
        setR1OpenAt(data.settings.round_1_open_at || '');
        setR1CloseAt(data.settings.round_1_close_at || '');
        setR2OpenAt(data.settings.round_2_open_at || '');
        setR2CloseAt(data.settings.round_2_close_at || '');
        setR3OpenAt(data.settings.round_3_open_at || '');
        setR3CloseAt(data.settings.round_3_close_at || '');
      }
      if (data.scheduleState) setScheduleState(data.scheduleState);
      if (data.matrix) setMatrix(data.matrix);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSetting = async (field: string, value: any) => {
    setSavingSettings(true);
    setMessage(null);
    try {
      const payload = { [field]: value };
      const res = await fetch('/api/admin/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (data.scheduleState) setScheduleState(data.scheduleState);
      setMessage({ type: 'success', text: `Setting "${field}" updated!` });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Failed to update setting' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleShiftStartDate = async () => {
    setSavingSettings(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shift_start_date: startDateInput })
      });
      const data = await res.json();
      if (data.settings) {
        setSettings(data.settings);
        setR1OpenAt(data.settings.round_1_open_at || '');
        setR1CloseAt(data.settings.round_1_close_at || '');
        setR2OpenAt(data.settings.round_2_open_at || '');
        setR2CloseAt(data.settings.round_2_close_at || '');
        setR3OpenAt(data.settings.round_3_open_at || '');
        setR3CloseAt(data.settings.round_3_close_at || '');
      }
      if (data.scheduleState) setScheduleState(data.scheduleState);
      setMessage({ type: 'success', text: 'Hackathon schedule shifted successfully to new start date!' });
      fetchMatrix();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Failed to shift schedule' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveTimestamps = async () => {
    setSavingSettings(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          round_1_open_at: r1OpenAt,
          round_1_close_at: r1CloseAt,
          round_2_open_at: r2OpenAt,
          round_2_close_at: r2CloseAt,
          round_3_open_at: r3OpenAt,
          round_3_close_at: r3CloseAt
        })
      });
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (data.scheduleState) setScheduleState(data.scheduleState);
      setMessage({ type: 'success', text: 'All round schedule timestamps saved!' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Failed to save timestamps' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleGlobalRoundAction = async (round: number, action: 'open_now' | 'close_now') => {
    if (action === 'close_now' && !confirm(`Forcibly CLOSE Round ${round}? Unsubmitted teams will be auto-zeroed.`)) {
      return;
    }

    setSavingSettings(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/rounds/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ round, action })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to execute global action.');
      setMessage({ type: 'success', text: data.message });
      fetchMatrix();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Global round action error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExecuteOverrideModal = async () => {
    setMessage(null);
    try {
      const res = await fetch('/api/admin/rounds/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: overrideModal.teamId,
          round: overrideModal.round,
          action: overrideModal.action,
          force_score: overrideModal.forceScore
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Override failed.');
      setMessage({ type: 'success', text: data.message });
      setOverrideModal(prev => ({ ...prev, open: false }));
      fetchMatrix();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Override error' });
    }
  };

  const handleEvaluateTeam = async (teamId: string, round?: number) => {
    setEvaluatingTeamId(teamId);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: teamId,
          round: round || undefined,
          evaluate_all_rounds: !round
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
      setMessage({ type: 'success', text: data.message });
      fetchMatrix();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Evaluation error' });
    } finally {
      setEvaluatingTeamId(null);
    }
  };

  const handleEvaluateBatchAll = async () => {
    setEvaluatingAll(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Batch evaluation failed.');
      setMessage({ type: 'success', text: data.message });
      fetchMatrix();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Batch evaluation error' });
    } finally {
      setEvaluatingAll(false);
    }
  };

  const handlePublishResults = async () => {
    if (!confirm("Are you sure you want to publish final results? This will reveal leaderboards and final ranks to all participants.")) {
      return;
    }
    handleUpdateSetting('results_published', true);
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center mx-auto text-purple-400">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-extrabold text-white">Administrator Access Restricted</h1>
              <p className="text-xs text-slate-400">
                Round scheduling, matrix overrides, and evaluation controls are restricted to authorized administrators.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-medium">
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wider">Admin Email</label>
                <input
                  type="email"
                  required
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  placeholder="dhina7250@gmail.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase tracking-wider">Password</label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-600/30 transition-all"
              >
                {authLoading ? 'Authenticating...' : 'Sign In as Administrator'}
              </button>
            </form>

            <div className="text-center pt-2 text-xs text-slate-500">
              Team Leader? <Link href="/login" className="text-purple-400 font-semibold hover:underline">Sign In Here</Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="flex items-center space-x-3 text-cyan-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Admin Round Matrix Console...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* HEADER BAR */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Link href="/admin" className="text-slate-400 hover:text-white transition">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/80 border border-amber-800 px-3 py-1 rounded-full flex items-center space-x-1">
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Operations Center</span>
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white mt-2">24-Hour Round Schedule & Matrix Engine</h1>
            <p className="text-slate-400 text-xs mt-1">
              Round 1 (20% H0-H4), Round 2 (30% H10-H14), Round 3 (50% H22-H24) schedule engine & manual overrides.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleEvaluateBatchAll}
              disabled={evaluatingAll}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 font-bold text-xs text-white shadow-lg transition flex items-center space-x-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>{evaluatingAll ? 'Evaluating All Teams...' : 'Evaluate All Teams (All Rounds)'}</span>
            </button>

            <button
              onClick={handlePublishResults}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 font-bold text-xs text-slate-950 transition flex items-center space-x-1.5 shadow-lg"
            >
              <Trophy className="w-4 h-4" />
              <span>Publish Official Results</span>
            </button>
          </div>
        </div>

        {/* FEEDBACK ALERT */}
        {message && (
          <div className={`p-4 rounded-2xl border flex items-center space-x-3 text-xs font-semibold ${
            message.type === 'success' ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300' : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* 1. SCHEDULE TIMESTAMPS & SHIFT CONTROL */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-bold text-white">Concrete Schedule Timestamps & Fast Date Shifter</h2>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-3 py-1 rounded-full">
              Automated Cron Processor Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* ROUND 1 TIMESTAMPS */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-indigo-400">Round 1 (20% Weight)</span>
                <span className="text-[10px] text-slate-400">Day 0 H0 → H4</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Opens At (ISO string)</label>
                  <input
                    type="text"
                    value={r1OpenAt}
                    onChange={(e) => setR1OpenAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Closes At (ISO string)</label>
                  <input
                    type="text"
                    value={r1CloseAt}
                    onChange={(e) => setR1CloseAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* ROUND 2 TIMESTAMPS */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-cyan-400">Round 2 (30% Weight)</span>
                <span className="text-[10px] text-slate-400">Day 0 H10 → H14</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Opens At (ISO string)</label>
                  <input
                    type="text"
                    value={r2OpenAt}
                    onChange={(e) => setR2OpenAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Closes At (ISO string)</label>
                  <input
                    type="text"
                    value={r2CloseAt}
                    onChange={(e) => setR2CloseAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* ROUND 3 TIMESTAMPS */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-purple-400">Round 3 (50% Weight)</span>
                <span className="text-[10px] text-slate-400">Day 1 H22 → H24</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Opens At (ISO string)</label>
                  <input
                    type="text"
                    value={r3OpenAt}
                    onChange={(e) => setR3OpenAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Closes At (ISO string)</label>
                  <input
                    type="text"
                    value={r3CloseAt}
                    onChange={(e) => setR3CloseAt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS & FAST START DATE SHIFT */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="text-xs text-slate-300 font-semibold">Shift Entire Schedule Start Date:</span>
              <input
                type="datetime-local"
                value={startDateInput}
                onChange={(e) => setStartDateInput(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-white rounded-lg px-3 py-1.5 focus:outline-none"
              />
              <button
                onClick={handleShiftStartDate}
                disabled={savingSettings}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition"
              >
                Apply Shift
              </button>
            </div>

            <button
              onClick={handleSaveTimestamps}
              disabled={savingSettings}
              className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold text-xs rounded-xl shadow-md transition"
            >
              Save Customized Timestamps
            </button>
          </div>
        </div>

        {/* 2. GLOBAL ROUND CONTROL BAR & MANUAL OVERRIDES */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-4">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Manual Round Overrides ("Force Open" / "Force Close & Auto-Zero")</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* ROUND 1 OVERRIDE */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-indigo-400">Round 1 (20%)</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  settings?.round_1_open ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                }`}>
                  {settings?.round_1_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-indigo-300">
                {scheduleState?.rounds?.[1]?.statusText || '—'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleGlobalRoundAction(1, 'open_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Open
                </button>
                <button
                  onClick={() => handleGlobalRoundAction(1, 'close_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Close
                </button>
              </div>
            </div>

            {/* ROUND 2 OVERRIDE */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-cyan-400">Round 2 (30%)</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  settings?.round_2_open ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                }`}>
                  {settings?.round_2_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-cyan-300">
                {scheduleState?.rounds?.[2]?.statusText || '—'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleGlobalRoundAction(2, 'open_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Open
                </button>
                <button
                  onClick={() => handleGlobalRoundAction(2, 'close_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Close
                </button>
              </div>
            </div>

            {/* ROUND 3 OVERRIDE */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-purple-400">Round 3 (50%)</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  settings?.round_3_open ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                }`}>
                  {settings?.round_3_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-purple-300">
                {scheduleState?.rounds?.[3]?.statusText || '—'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleGlobalRoundAction(3, 'open_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Open
                </button>
                <button
                  onClick={() => handleGlobalRoundAction(3, 'close_now')}
                  disabled={savingSettings}
                  className="py-1.5 px-2 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-[11px] rounded-lg transition"
                >
                  Force Close
                </button>
              </div>
            </div>

            {/* CURRENT ACTIVE ROUND SELECTOR */}
            <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-3">
              <span className="text-xs font-mono font-bold text-amber-400 block">Active Round Indicator</span>
              <p className="text-[11px] text-slate-400">Sets global active step for dashboards</p>
              <select
                value={settings?.current_round || 1}
                onChange={(e) => handleUpdateSetting('current_round', Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value={1}>Round 1: Idea Presentation</option>
                <option value={2}>Round 2: Progress Review</option>
                <option value={3}>Round 3: Final Output & Demo</option>
              </select>
            </div>
          </div>
        </div>

        {/* TEAM MATRIX TABLE */}
        <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Participating Teams Round Matrix ({matrix.length} Teams)</span>
            </h2>
            <button
              onClick={fetchMatrix}
              className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Matrix</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase bg-slate-900/50">
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Problem</th>
                  <th className="py-3 px-4">Round 1 (20%)</th>
                  <th className="py-3 px-4">Round 2 (30%)</th>
                  <th className="py-3 px-4">Round 3 (50%)</th>
                  <th className="py-3 px-4">Combined Score</th>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {matrix.map(({ team, problem, roundStatuses, r1, r2, r3, finalScore, rank }) => {
                  const r1Status = roundStatuses.find((rs: any) => rs.round === 1);
                  const r2Status = roundStatuses.find((rs: any) => rs.round === 2);
                  const r3Status = roundStatuses.find((rs: any) => rs.round === 3);

                  const isEvaluating = evaluatingTeamId === team.id;

                  return (
                    <tr key={team.id} className="hover:bg-slate-900/40 transition">
                      <td className="py-4 px-4 font-semibold text-white">
                        <div>{team.team_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{team.id}</div>
                      </td>

                      <td className="py-4 px-4 text-slate-300">
                        {problem ? (
                          <span className="text-[11px] line-clamp-1 max-w-[180px]" title={problem.title}>
                            {problem.title}
                          </span>
                        ) : (
                          <span className="text-amber-500 font-bold">Unclaimed</span>
                        )}
                      </td>

                      {/* R1 */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                              r1Status?.auto_zero ? 'bg-rose-950 text-rose-300 border border-rose-800' : r1Status?.status === 'scored' ? 'bg-purple-950 text-purple-300' : r1Status?.status === 'submitted' ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {r1Status?.auto_zero ? 'Auto-Zero (0)' : r1Status?.status || 'not_submitted'}
                            </span>
                          </div>
                          {r1Status?.score !== null && r1Status?.score !== undefined && (
                            <div className="font-mono font-bold text-purple-300">{r1Status.score} / 100</div>
                          )}
                          <div className="flex items-center space-x-2 pt-0.5">
                            <button
                              onClick={() => handleEvaluateTeam(team.id, 1)}
                              disabled={isEvaluating}
                              className="text-[10px] text-indigo-400 hover:underline"
                            >
                              Eval R1
                            </button>
                            <button
                              onClick={() => setOverrideModal({
                                open: true,
                                teamId: team.id,
                                teamName: team.team_name,
                                round: 1,
                                action: 'reopen',
                                forceScore: 85
                              })}
                              className="text-[10px] text-amber-400 hover:underline"
                            >
                              Override
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* R2 */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1.5">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                              r2Status?.auto_zero ? 'bg-rose-950 text-rose-300 border border-rose-800' : r2Status?.status === 'scored' ? 'bg-purple-950 text-purple-300' : r2Status?.status === 'submitted' ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {r2Status?.auto_zero ? 'Auto-Zero (0)' : r2Status?.status || 'not_submitted'}
                            </span>
                            {r2 && <span className="text-[10px] font-mono text-cyan-400">{r2.completion_percent}%</span>}
                          </div>
                          {r2Status?.score !== null && r2Status?.score !== undefined && (
                            <div className="font-mono font-bold text-purple-300">{r2Status.score} / 100</div>
                          )}
                          <div className="flex items-center space-x-2 pt-0.5">
                            <button
                              onClick={() => handleEvaluateTeam(team.id, 2)}
                              disabled={isEvaluating}
                              className="text-[10px] text-cyan-400 hover:underline"
                            >
                              Eval R2
                            </button>
                            <button
                              onClick={() => setOverrideModal({
                                open: true,
                                teamId: team.id,
                                teamName: team.team_name,
                                round: 2,
                                action: 'reopen',
                                forceScore: 85
                              })}
                              className="text-[10px] text-amber-400 hover:underline"
                            >
                              Override
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* R3 */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                            r3Status?.auto_zero ? 'bg-rose-950 text-rose-300 border border-rose-800' : r3Status?.status === 'scored' ? 'bg-purple-950 text-purple-300' : r3Status?.status === 'submitted' ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {r3Status?.auto_zero ? 'Auto-Zero (0)' : r3Status?.status || 'not_submitted'}
                          </span>
                          {r3Status?.score !== null && r3Status?.score !== undefined && (
                            <div className="font-mono font-bold text-purple-300">{r3Status.score} / 100</div>
                          )}
                          <div className="flex items-center space-x-2 pt-0.5">
                            <button
                              onClick={() => handleEvaluateTeam(team.id, 3)}
                              disabled={isEvaluating}
                              className="text-[10px] text-purple-400 hover:underline"
                            >
                              Eval R3
                            </button>
                            <button
                              onClick={() => setOverrideModal({
                                open: true,
                                teamId: team.id,
                                teamName: team.team_name,
                                round: 3,
                                action: 'reopen',
                                forceScore: 85
                              })}
                              className="text-[10px] text-amber-400 hover:underline"
                            >
                              Override
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* COMBINED SCORE */}
                      <td className="py-4 px-4 font-mono font-black text-amber-300 text-sm">
                        {finalScore !== null && finalScore !== undefined ? `${finalScore} / 100` : '—'}
                      </td>

                      {/* RANK */}
                      <td className="py-4 px-4 font-mono font-bold text-white">
                        {rank ? `#${rank}` : '—'}
                      </td>

                      {/* ACTIONS */}
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => handleEvaluateTeam(team.id)}
                          disabled={isEvaluating}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold rounded-lg transition disabled:opacity-50"
                        >
                          {isEvaluating ? 'Evaluating...' : 'Eval All Rounds'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* TEAM OVERRIDE MODAL */}
      {overrideModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>Override Round {overrideModal.round}</span>
              </h3>
              <button
                onClick={() => setOverrideModal(prev => ({ ...prev, open: false }))}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-300">
                Target Team: <span className="font-bold text-white">{overrideModal.teamName}</span>
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Select Action</label>
                <select
                  value={overrideModal.action}
                  onChange={(e) => setOverrideModal(prev => ({ ...prev, action: e.target.value as any }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                >
                  <option value="reopen">Reopen Round (Clear score & set not_submitted)</option>
                  <option value="force_score">Force Score (Manually override score)</option>
                </select>
              </div>

              {overrideModal.action === 'force_score' && (
                <div>
                  <label className="text-slate-400 block mb-1">Enter Override Score (0 - 100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={overrideModal.forceScore}
                    onChange={(e) => setOverrideModal(prev => ({ ...prev, forceScore: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 font-mono text-white"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setOverrideModal(prev => ({ ...prev, open: false }))}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteOverrideModal}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md"
              >
                Execute Override
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
