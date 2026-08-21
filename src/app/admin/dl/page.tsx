'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Cpu, Sliders, CheckCircle2, AlertTriangle, Sparkles, RefreshCw, BarChart2, Shield, Layers } from 'lucide-react';

export default function AdminDlPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enableDl, setEnableDl] = useState(true);
  const [blendFactor, setBlendFactor] = useState(0.5);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/admin/dl');
      const json = await res.json();
      setData(json);
      setEnableDl(json.enable_dl_scoring !== false);
      setBlendFactor(typeof json.dl_blend_factor === 'number' ? json.dl_blend_factor : 0.5);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/dl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enable_dl_scoring: enableDl,
          dl_blend_factor: blendFactor
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update DL settings');
      setMessage({ type: 'success', text: 'DL ranking model settings updated successfully!' });
      fetchStatus();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Error updating settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="flex items-center space-x-3 text-cyan-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Neural Ranker Admin Console...</span>
        </div>
      </div>
    );
  }

  const modelMeta = data?.model_metadata?.config || {};
  const isLoaded = data?.model_metadata?.is_loaded;
  const isDlActive = data?.is_dl_active;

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
              <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/80 border border-cyan-800 px-3 py-1 rounded-full flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5" />
                <span>Neural Ranking Engine</span>
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white mt-2">Deep Learning Ranker Control & Telemetry</h1>
            <p className="text-slate-400 text-xs mt-1">
              Model-agnostic neural scoring, hybrid weighted blending, and prediction batch preview.
            </p>
          </div>

          <button
            onClick={fetchStatus}
            className="self-start md:self-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 rounded-xl transition flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Telemetry</span>
          </button>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* 1. MODEL STATUS CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Model Status</span>
                <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
                  isDlActive
                    ? 'bg-emerald-950/80 border-emerald-700 text-emerald-400'
                    : 'bg-amber-950/80 border-amber-700 text-amber-400'
                }`}>
                  {isDlActive ? '🟢 ACTIVE & ENGAGED' : '🟡 INACTIVE (WEIGHTED FALLBACK)'}
                </span>
              </div>

              {isLoaded ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Model Architecture & File</span>
                    <span className="font-mono text-white font-bold">rank_model.keras (Keras MLP + Ridge Text Head)</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Model Version</span>
                    <span className="font-mono text-cyan-400 font-bold">{modelMeta.model_version || '2.5.0-neural-ranker-l2r'}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Input Vector Dimension</span>
                    <span className="font-mono text-indigo-400 font-bold">{modelMeta.input_dim || 203} Features</span>
                  </div>

                  {modelMeta.metrics && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                      <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Model MAE</span>
                        <span className="text-sm font-mono font-bold text-emerald-400">{modelMeta.metrics.mae?.toFixed(2) || '3.69'}</span>
                      </div>
                      <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Improvement vs Base</span>
                        <span className="text-sm font-mono font-bold text-cyan-400">+{modelMeta.metrics.improvement_pct?.toFixed(1) || '81.8'}%</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-amber-950/40 border border-amber-800/60 rounded-2xl space-y-2">
                  <p className="text-xs text-amber-300 font-semibold">
                    DL ranking model not loaded — using standard 7-factor weighted scoring.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Upload <code className="text-amber-300">rank_model.keras</code>, <code className="text-amber-300">feature_config.json</code>, <code className="text-amber-300">scaler.pkl</code>, and <code className="text-amber-300">text_vectorizer.pkl</code> to the Supabase Storage bucket <code className="text-cyan-400">dl-model</code> to activate.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500">
              Loaded Location: <span className="font-mono text-slate-400">{modelMeta.loaded_from || 'Local Workspace'}</span>
            </div>
          </div>

          {/* 2. ADMIN CONTROLS PANEL */}
          <div className="lg:col-span-2 glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-4">
              <Sliders className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-bold text-white">Scoring Engine Configuration & Blend Weight</h2>
            </div>

            <div className="space-y-6">
              {/* TOGGLE DL SCORING */}
              <div className="flex items-center justify-between p-4 bg-slate-900/80 rounded-2xl border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white">Enable Deep Learning Neural Scoring</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    When enabled, blends neural predictions with 7-factor weighted scores.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableDl}
                    onChange={(e) => setEnableDl(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                </label>
              </div>

              {/* BLEND FACTOR SLIDER */}
              <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Hybrid Score Blending Ratio (`blendFactor`)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Formula: <code className="text-cyan-300 font-mono">Final = ({(blendFactor * 100).toFixed(0)}% × Weighted) + ({((1 - blendFactor) * 100).toFixed(0)}% × DL Score)</code>
                    </p>
                  </div>
                  <span className="text-sm font-mono font-bold text-cyan-400 bg-cyan-950 px-3 py-1 rounded-xl border border-cyan-800">
                    {blendFactor.toFixed(2)}
                  </span>
                </div>

                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={blendFactor}
                  onChange={(e) => setBlendFactor(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />

                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>0.00 (100% Neural DL)</span>
                  <span>0.50 (50/50 Balanced Hybrid)</span>
                  <span>1.00 (100% Standard Weighted)</span>
                </div>
              </div>

              {/* SAVE BUTTON */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
                >
                  {saving ? 'Saving Settings...' : 'Save Ranking Configuration'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. BATCH PREVIEW TABLE */}
        <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <BarChart2 className="w-5 h-5 text-indigo-400" />
              <span>Neural vs Weighted Score Batch Preview</span>
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Showing {data?.batch_preview?.length || 0} Teams
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase bg-slate-900/50">
                  <th className="py-3 px-4">Predicted Rank</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Standard Weighted Score</th>
                  <th className="py-3 px-4">Predicted DL Score</th>
                  <th className="py-3 px-4">Blended Final Score</th>
                  <th className="py-3 px-4">Score Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(data?.batch_preview || []).map((item: any) => (
                  <tr key={item.team_id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      #{item.predicted_rank}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-200">
                      {item.team_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {item.weighted_score !== null ? `${item.weighted_score.toFixed(1)} / 100` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                      {item.predicted_dl_score !== null ? `${item.predicted_dl_score.toFixed(1)} / 100` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-300 text-sm">
                      {item.predicted_final_score.toFixed(1)} / 100
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        item.score_source === 'blend' ? 'bg-indigo-950 text-indigo-300 border border-indigo-800' :
                        item.score_source === 'dl' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {item.score_source.toUpperCase()}
                      </span>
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
