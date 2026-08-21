'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface PairedTeam {
  team_id: string;
  team_name: string;
  leader_email: string;
  human_final: number;
  agent_final: number;
  difference: number;
  abs_difference: number;
  needs_review: boolean;
  is_override: boolean;
  r1_agent: number;
  r2_agent: number;
  r3_agent: number;
  r1_human: number;
  r2_human: number;
  r3_human: number;
  problem_title: string;
  confidence: 'High' | 'Medium' | 'Low';
}

interface FairnessReport {
  total_teams: number;
  mae: number;
  rmse: number;
  signed_bias: number;
  pearson_r: number;
  spearman_rho: number;
  kendall_tau: number;
  practical_agreement: {
    within5: number;
    within10: number;
    within15: number;
  };
  summary_text: string;
}

interface PersonaPrompt {
  id: string;
  agent_id: string;
  persona_name: string;
  role_title: string;
  company: string;
  prompt_text: string;
  version: number;
  updated_at: string;
}

interface AuditLog {
  id: string;
  action_type: string;
  details: string;
  performed_by: string;
  timestamp: string;
}

export default function AdminFairnessPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'comparison' | 'weight_tuner' | 'prompt_tuner' | 'appeals_audit'>('comparison');
  const [sampleFilter, setSampleFilter] = useState('all');

  const [report, setReport] = useState<FairnessReport | null>(null);
  const [teams, setTeams] = useState<PairedTeam[]>([]);
  const [personaPrompts, setPersonaPrompts] = useState<PersonaPrompt[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Weight Tuner State
  const [r1Weight, setR1Weight] = useState(20);
  const [r2Weight, setR2Weight] = useState(30);
  const [r3Weight, setR3Weight] = useState(50);
  const [simReport, setSimReport] = useState<FairnessReport | null>(null);
  const [savingWeights, setSavingWeights] = useState(false);

  // Prompt Tuner State
  const [selectedAgent, setSelectedAgent] = useState('google_data_eng');
  const [editablePromptText, setEditablePromptText] = useState('');
  const [savingPrompt, setSavingPrompt] = useState(false);

  const fetchFairnessData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/fairness?sample=${sampleFilter}`);
      const data = await res.json();
      if (data.success) {
        setReport(data.report);
        setTeams(data.teams);
        setPersonaPrompts(data.persona_prompts);
        setAuditLogs(data.audit_logs);
        if (data.settings) {
          setR1Weight(Math.round((data.settings.round_1_weight || 0.20) * 100));
          setR2Weight(Math.round((data.settings.round_2_weight || 0.30) * 100));
          setR3Weight(Math.round((data.settings.round_3_weight || 0.50) * 100));
        }
      }
    } catch (err) {
      console.error('Failed to load fairness data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFairnessData();
  }, [sampleFilter]);

  useEffect(() => {
    const current = personaPrompts.find(p => p.agent_id === selectedAgent);
    if (current) setEditablePromptText(current.prompt_text);
  }, [selectedAgent, personaPrompts]);

  const handleResimulateWeights = async () => {
    try {
      const res = await fetch('/api/admin/fairness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resimulate',
          r1_weight: r1Weight,
          r2_weight: r2Weight,
          r3_weight: r3Weight
        })
      });
      const data = await res.json();
      if (data.success) {
        setSimReport(data.report);
      }
    } catch (e) {
      console.error('Resimulation error:', e);
    }
  };

  const handleSuggestWeights = async () => {
    try {
      const res = await fetch('/api/admin/fairness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suggest_weights' })
      });
      const data = await res.json();
      if (data.success && data.suggestions) {
        setR1Weight(data.suggestions.r1_weight);
        setR2Weight(data.suggestions.r2_weight);
        setR3Weight(data.suggestions.r3_weight);
        alert(`Suggested Optimal Weights: R1=${data.suggestions.r1_weight}%, R2=${data.suggestions.r2_weight}%, R3=${data.suggestions.r3_weight}% (MAE = ${data.suggestions.mae})`);
      }
    } catch (e) {
      console.error('Suggest weights error:', e);
    }
  };

  const handleSaveWeights = async () => {
    setSavingWeights(true);
    try {
      const res = await fetch('/api/admin/fairness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_weights',
          r1_weight: r1Weight,
          r2_weight: r2Weight,
          r3_weight: r3Weight
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Scoring weights saved successfully!');
        fetchFairnessData();
      }
    } catch (e) {
      console.error('Save weights error:', e);
    } finally {
      setSavingWeights(false);
    }
  };

  const handleSavePersonaPrompt = async () => {
    setSavingPrompt(true);
    try {
      const res = await fetch('/api/admin/fairness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_persona',
          agent_id: selectedAgent,
          prompt_text: editablePromptText
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Persona system prompt updated successfully!');
        setPersonaPrompts(data.persona_prompts);
        fetchFairnessData();
      }
    } catch (e) {
      console.error('Save prompt error:', e);
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleToggleOverride = async (teamId: string, currentOverride: boolean, humanScore: number) => {
    try {
      const res = await fetch('/api/admin/fairness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'human_override',
          team_id: teamId,
          is_override: !currentOverride,
          human_score: humanScore
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchFairnessData();
      }
    } catch (e) {
      console.error('Override error:', e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      {/* Top Header & Breadcrumbs */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 mb-2">
              <Link href="/admin/dashboard" className="hover:underline">Admin Panel</Link>
              <span>/</span>
              <span className="text-slate-400">Fairness & Alignment Audit</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              ⚖️ AI Judging Fairness & Alignment Suite
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Statistical agreement metrics, side-by-side human vs agent score auditing, weight optimization, and persona prompt tuning.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchFairnessData}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-slate-200 transition flex items-center gap-2"
            >
              🔄 Refresh Data
            </button>
            <Link
              href="/admin/dl"
              className="px-4 py-2 bg-indigo-600/30 border border-indigo-500/40 hover:bg-indigo-600/50 rounded-lg text-xs font-semibold text-indigo-200 transition"
            >
              🤖 DL Ranker Panel
            </Link>
          </div>
        </div>

        {/* Summary Rating Banner */}
        {report && (
          <div className="mt-6 p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 text-sm font-medium flex items-center justify-between shadow-lg backdrop-blur-md">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">📊</span>
              <div>
                <span className="font-bold text-indigo-100">Statistical Agreement Summary:</span> {report.summary_text}
              </div>
            </div>
            <span className="px-3 py-1 bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-xs rounded-full font-mono">
              {report.total_teams} Evaluated Teams
            </span>
          </div>
        )}
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Metric Cards Grid */}
        {report && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
              <div className="text-xs text-slate-400 font-mono">Mean Abs Error (MAE)</div>
              <div className="text-2xl font-bold text-cyan-400 mt-1">{report.mae} pts</div>
              <div className="text-[10px] text-slate-500 mt-1">Target: &lt; 5.0 pts</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
              <div className="text-xs text-slate-400 font-mono">Signed Bias</div>
              <div className={`text-2xl font-bold mt-1 ${report.signed_bias > 0 ? 'text-amber-400' : 'text-purple-400'}`}>
                {report.signed_bias > 0 ? `+${report.signed_bias}` : report.signed_bias} pts
              </div>
              <div className="text-[10px] text-slate-500 mt-1">{report.signed_bias > 0 ? 'Agent Generous' : 'Agent Strict'}</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
              <div className="text-xs text-slate-400 font-mono">Pearson (r) / Spearman (ρ)</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{report.pearson_r} / {report.spearman_rho}</div>
              <div className="text-[10px] text-slate-500 mt-1">Correlation Index</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
              <div className="text-xs text-slate-400 font-mono">Kendall Tau (τ)</div>
              <div className="text-2xl font-bold text-indigo-400 mt-1">{report.kendall_tau}</div>
              <div className="text-[10px] text-slate-500 mt-1">Ordering Concordance</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl backdrop-blur-sm">
              <div className="text-xs text-slate-400 font-mono">Agreement (±10 pts)</div>
              <div className="text-2xl font-bold text-teal-400 mt-1">{report.practical_agreement.within10}%</div>
              <div className="text-[10px] text-slate-500 mt-1">±5 pts: {report.practical_agreement.within5}%</div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 space-x-6 text-sm font-semibold">
          <button
            onClick={() => setActiveTab('comparison')}
            className={`pb-3 transition border-b-2 ${activeTab === 'comparison' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            📋 Score Comparison & Disagreements
          </button>

          <button
            onClick={() => setActiveTab('weight_tuner')}
            className={`pb-3 transition border-b-2 ${activeTab === 'weight_tuner' ? 'border-indigo-400 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            🎛️ Interactive Weight Tuner
          </button>

          <button
            onClick={() => setActiveTab('prompt_tuner')}
            className={`pb-3 transition border-b-2 ${activeTab === 'prompt_tuner' ? 'border-purple-400 text-purple-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            🧠 Persona Prompt Tuner
          </button>

          <button
            onClick={() => setActiveTab('appeals_audit')}
            className={`pb-3 transition border-b-2 ${activeTab === 'appeals_audit' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            🛡️ Overrides, Appeals & Audit Log
          </button>
        </div>

        {/* TAB 1: SCORE COMPARISON TABLE */}
        {activeTab === 'comparison' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <span>Side-by-Side Human vs AI Score Comparison</span>
              </h2>

              <div className="flex items-center space-x-3">
                <span className="text-xs text-slate-400 font-mono">Sample Filter:</span>
                <select
                  value={sampleFilter}
                  onChange={(e) => setSampleFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Evaluated Teams ({teams.length})</option>
                  <option value="anomalies">Anomalies / Needs Review (|diff| &gt; 15)</option>
                  <option value="random_20">Random 20 Sample</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-800/80 text-slate-300 uppercase font-mono border-b border-slate-700">
                  <tr>
                    <th className="p-3">Team Name</th>
                    <th className="p-3">Human Score</th>
                    <th className="p-3">Agent Score</th>
                    <th className="p-3">Difference</th>
                    <th className="p-3">Confidence</th>
                    <th className="p-3">R1 / R2 / R3 (Agent)</th>
                    <th className="p-3">Human Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {teams.map((t) => (
                    <tr key={t.team_id} className={`hover:bg-slate-800/30 transition ${t.needs_review ? 'bg-amber-950/20' : ''}`}>
                      <td className="p-3 font-semibold text-slate-200">
                        <div>{t.team_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{t.team_id}</div>
                      </td>

                      <td className="p-3 font-bold text-emerald-400">
                        {t.human_final} pts
                      </td>

                      <td className="p-3 font-bold text-cyan-400">
                        {t.agent_final} pts
                      </td>

                      <td className="p-3 font-bold">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono ${Math.abs(t.difference) > 15 ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : (Math.abs(t.difference) > 5 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300')}`}>
                          {t.difference > 0 ? `+${t.difference}` : t.difference} pts
                        </span>
                      </td>

                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${t.confidence === 'High' ? 'bg-emerald-500/20 text-emerald-300' : (t.confidence === 'Medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300')}`}>
                          {t.confidence}
                        </span>
                      </td>

                      <td className="p-3 text-slate-400 font-mono">
                        {t.r1_agent} / {t.r2_agent} / {t.r3_agent}
                      </td>

                      <td className="p-3">
                        <button
                          onClick={() => handleToggleOverride(t.team_id, t.is_override, t.human_final)}
                          className={`px-2.5 py-1 rounded text-[10px] font-semibold transition ${t.is_override ? 'bg-rose-600/40 text-rose-200 border border-rose-500/50 hover:bg-rose-600/60' : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'}`}
                        >
                          {t.is_override ? 'Active Override' : 'Use Human Score'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: INTERACTIVE WEIGHT TUNER */}
        {activeTab === 'weight_tuner' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100 mb-1">🎛️ Interactive Weight Tuner & Grid Search Optimizer</h2>
              <p className="text-xs text-slate-400">
                Adjust round weights and instantly re-simulate scores across all submissions without invoking expensive LLM calls.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
              <div>
                <label className="text-xs font-mono text-slate-300 flex justify-between">
                  <span>Round 1 Weight (Idea)</span>
                  <span className="text-cyan-400 font-bold">{r1Weight}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="40"
                  value={r1Weight}
                  onChange={(e) => setR1Weight(Number(e.target.value))}
                  className="w-full mt-2 accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 flex justify-between">
                  <span>Round 2 Weight (Progress)</span>
                  <span className="text-indigo-400 font-bold">{r2Weight}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="50"
                  value={r2Weight}
                  onChange={(e) => setR2Weight(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-400 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 flex justify-between">
                  <span>Round 3 Weight (Final Output)</span>
                  <span className="text-purple-400 font-bold">{r3Weight}%</span>
                </label>
                <input
                  type="range"
                  min="20"
                  max="70"
                  value={r3Weight}
                  onChange={(e) => setR3Weight(Number(e.target.value))}
                  className="w-full mt-2 accent-purple-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleResimulateWeights}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
              >
                ⚡ Re-simulate Scores
              </button>

              <button
                onClick={handleSuggestWeights}
                className="px-4 py-2 bg-purple-600/30 border border-purple-500/40 text-purple-200 hover:bg-purple-600/50 rounded-lg text-xs font-semibold transition"
              >
                💡 Suggest Optimal Weights (Grid Search)
              </button>

              <button
                onClick={handleSaveWeights}
                disabled={savingWeights}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {savingWeights ? 'Saving...' : '💾 Apply & Save Config'}
              </button>
            </div>

            {simReport && (
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30 space-y-2">
                <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono">Re-simulated Alignment Results:</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>New MAE: <span className="font-bold text-cyan-400">{simReport.mae} pts</span></div>
                  <div>New Bias: <span className="font-bold text-amber-400">{simReport.signed_bias} pts</span></div>
                  <div>New Pearson (r): <span className="font-bold text-emerald-400">{simReport.pearson_r}</span></div>
                  <div>Within ±10 pts: <span className="font-bold text-purple-400">{simReport.practical_agreement.within10}%</span></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PERSONA PROMPT TUNER */}
        {activeTab === 'prompt_tuner' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100 mb-1">🧠 Persona Prompt Alignment Tuner</h2>
              <p className="text-xs text-slate-400">
                Tune senior engineer persona system prompts based on observed strictness or generosity.
              </p>
            </div>

            <div className="flex space-x-3 overflow-x-auto pb-2">
              {personaPrompts.map(p => (
                <button
                  key={p.agent_id}
                  onClick={() => setSelectedAgent(p.agent_id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap border ${selectedAgent === p.agent_id ? 'bg-purple-600/30 border-purple-500 text-purple-200' : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                >
                  {p.persona_name} ({p.company})
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <label className="text-xs font-mono text-slate-300 block">
                System Prompt Guidance (v{personaPrompts.find(p => p.agent_id === selectedAgent)?.version || 1}):
              </label>
              <textarea
                value={editablePromptText}
                onChange={(e) => setEditablePromptText(e.target.value)}
                rows={6}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-purple-500"
              />

              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs space-y-1">
                <span className="font-bold text-purple-300">💡 Recommended Prompt Additions:</span>
                <ul className="list-disc list-inside text-slate-400 space-y-1 mt-1">
                  <li>If agent is too generous: <code className="text-purple-200 bg-slate-900 px-1 rounded">&quot;Be critical: strong work earns 70-85, exceptional work 85+, average work 50-70.&quot;</code></li>
                  <li>If over-penalizing missing demos: <code className="text-purple-200 bg-slate-900 px-1 rounded">&quot;A missing demo in static submission mode is not a failure; only penalize when a claimed URL is broken.&quot;</code></li>
                  <li>If over-crediting verbose text: <code className="text-purple-200 bg-slate-900 px-1 rounded">&quot;Judge substance over verbosity; a concise correct answer beats a long vague one.&quot;</code></li>
                </ul>
              </div>

              <button
                onClick={handleSavePersonaPrompt}
                disabled={savingPrompt}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                {savingPrompt ? 'Saving...' : '💾 Save Persona Prompt Version'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: APPEALS & AUDIT LOG */}
        {activeTab === 'appeals_audit' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100 mb-1">🛡️ Audit Log & Guardrails</h2>
              <p className="text-xs text-slate-400">
                Traceable history of weight changes, prompt revisions, human overrides, and appeal resolutions.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-800/80 text-slate-300 uppercase font-mono border-b border-slate-700">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Action Type</th>
                    <th className="p-3">Details</th>
                    <th className="p-3">Performed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition">
                      <td className="p-3 text-slate-400 font-mono">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>

                      <td className="p-3 font-semibold">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${log.action_type === 'weight_change' ? 'bg-indigo-500/20 text-indigo-300' : (log.action_type === 'prompt_change' ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300')}`}>
                          {log.action_type}
                        </span>
                      </td>

                      <td className="p-3 text-slate-200">
                        {log.details}
                      </td>

                      <td className="p-3 text-slate-400 font-mono">
                        {log.performed_by}
                      </td>
                    </tr>
                  ))}

                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-slate-500">
                        No audit log entries recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
