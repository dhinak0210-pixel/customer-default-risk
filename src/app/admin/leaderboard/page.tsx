'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { 
  Trophy, 
  Sparkles, 
  Lock, 
  Unlock, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Search, 
  BarChart3, 
  Eye, 
  FileCode, 
  ExternalLink, 
  GitBranch, 
  Award,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Bot
} from 'lucide-react';

interface LeaderboardItem {
  rank: number;
  team_id: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  problem_title: string;
  problem_category: string;
  submission_title: string;
  demo_link: string;
  github_url: string;
  final_score: number;
  agent_scores: Record<string, number>;
  engineer_feedback: Record<string, { feedback: string; score: number; recommendations: string[] }>;
  demo_checklist: { feature: string; status: 'PASS' | 'PARTIAL' | 'FAIL'; note: string }[];
  demo_screenshots: string[];
  anomaly_flags: string[];
}

export default function AdminLeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [published, setPublished] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard?preview=true');
      const data = await res.json();
      setPublished(data.published || false);
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard);
      }
    } catch (e) {
      console.error('Failed to fetch leaderboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const handleTogglePublish = async () => {
    setPublishing(true);
    try {
      const action = published ? 'unpublish' : 'publish';
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (data.success) {
        setPublished(data.published);
        alert(data.message);
      } else {
        alert(data.error || 'Failed to update publishing state.');
      }
    } catch (e) {
      alert('Error updating published status.');
    } finally {
      setPublishing(false);
    }
  };

  const filtered = leaderboard.filter(item =>
    (item.team_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.leader_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.problem_title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Header Banner */}
        <div className="mb-8 p-8 rounded-2xl bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-cyan-900/40 border border-purple-500/30 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-3">
                <Trophy className="w-3.5 h-3.5" />
                Admin Leaderboard & Results Publishing Hub
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Official Hackathon Leaderboard
              </h1>
              <p className="text-slate-300 mt-2 max-w-2xl text-sm sm:text-base">
                Review evaluated teams, inspect scorecards, and lock/publish results to team dashboards and the public leaderboard.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleTogglePublish}
                disabled={publishing}
                className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition shadow-xl active:scale-95 disabled:opacity-50 ${
                  published
                    ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 shadow-amber-600/20'
                    : 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-emerald-500/20'
                }`}
              >
                {published ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Unpublish Results
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    Publish Results to All Teams
                  </>
                )}
              </button>

              <button
                onClick={fetchLeaderboard}
                disabled={loading}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white transition active:scale-95"
                title="Refresh Leaderboard"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Current Publication Status Bar */}
        <div className={`mb-6 p-4 rounded-xl border flex items-center justify-between backdrop-blur-md ${
          published 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          <div className="flex items-center gap-3">
            {published ? <ShieldCheck className="w-5 h-5 text-emerald-400" /> : <Lock className="w-5 h-5 text-amber-400" />}
            <div>
              <span className="font-bold text-sm">
                {published ? 'Leaderboard Status: PUBLISHED' : 'Leaderboard Status: UNPUBLISHED & LOCKED'}
              </span>
              <p className="text-xs text-slate-400 mt-0.5">
                {published 
                  ? 'Results are visible on team dashboards and the public leaderboard page.' 
                  : 'Teams see "Results coming soon". Publish when judging is finalized.'}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search ranked teams, problem statements..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
          />
        </div>

        {/* Leaderboard Table / Cards */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-purple-500 border-t-transparent mb-4" />
            <p className="text-slate-400 text-sm">Loading evaluated leaderboard standings...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-slate-900/40 rounded-xl border border-slate-800 p-8">
            <Trophy className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-300">No evaluated teams on leaderboard</h3>
            <p className="text-slate-500 text-sm mt-1">Run AI evaluations on /admin/teams to populate the leaderboard.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const isExpanded = expandedTeamId === item.team_id;
              const isTop3 = item.rank <= 3;
              
              const badgeStyle = 
                item.rank === 1 ? 'bg-amber-400 text-slate-950 font-extrabold shadow-amber-400/20' :
                item.rank === 2 ? 'bg-slate-300 text-slate-950 font-extrabold shadow-slate-300/20' :
                item.rank === 3 ? 'bg-amber-700 text-white font-extrabold shadow-amber-700/20' :
                'bg-slate-800 text-slate-300 border border-slate-700';

              return (
                <div
                  key={item.team_id}
                  className={`bg-slate-900/80 rounded-2xl border transition backdrop-blur-md overflow-hidden ${
                    isExpanded ? 'border-purple-500/50 shadow-xl' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Summary Bar */}
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    
                    <div className="flex items-center gap-4">
                      {/* Rank Badge */}
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg shadow-lg ${badgeStyle}`}>
                        {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-white">{item.team_name}</h3>
                          {isTop3 && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">
                              Top Winner
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-cyan-400 mt-0.5">
                          Problem: {item.problem_title} ({item.problem_category})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      {/* Score Badge */}
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">Final AI Score</div>
                        <div className="text-2xl font-extrabold text-white">{item.final_score}/100</div>
                      </div>

                      {/* Expand Toggle */}
                      <button
                        onClick={() => setExpandedTeamId(isExpanded ? null : item.team_id)}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Scorecard */}
                  {isExpanded && (
                    <div className="p-6 bg-slate-950/90 border-t border-slate-800 space-y-6">
                      
                      {/* Anomaly Badges */}
                      {item.anomaly_flags && item.anomaly_flags.length > 0 && (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                          <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Anomaly Flags
                          </h4>
                          <ul className="list-disc list-inside text-xs text-amber-200/90 space-y-0.5">
                            {item.anomaly_flags.map((flag: any, idx: number) => {
                              const text = typeof flag === 'string' ? flag : (flag?.note || flag?.type || flag?.flag || JSON.stringify(flag));
                              return <li key={idx}>{text}</li>;
                            })}
                          </ul>
                        </div>
                      )}

                      {/* 7-Factor Radar Breakdown */}
                      <div className="space-y-3 bg-slate-900 p-5 rounded-xl border border-slate-800">
                        <h4 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider">
                          <BarChart3 className="w-4 h-4 text-purple-400" />
                          7-Factor AI Score Breakdown
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {Object.entries(item.agent_scores || {}).map(([key, val]) => (
                            <div key={key} className="space-y-1">
                              <div className="flex justify-between text-xs font-medium">
                                <span className="text-slate-300">{key}</span>
                                <span className="text-cyan-400 font-bold">{val}/100</span>
                              </div>
                              <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full"
                                  style={{ width: `${val}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Playwright Feature Checklist */}
                      {item.demo_checklist && item.demo_checklist.length > 0 && (
                        <div className="space-y-3 bg-slate-900 p-5 rounded-xl border border-slate-800">
                          <h4 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider">
                            <FileCode className="w-4 h-4 text-emerald-400" />
                            Playwright Demo Feature Checklist Report
                          </h4>

                          <div className="space-y-2">
                            {item.demo_checklist.map((featItem, i) => (
                              <div key={i} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-start justify-between gap-3 text-xs">
                                <div>
                                  <div className="font-semibold text-slate-200">{featItem.feature}</div>
                                  <div className="text-slate-400 mt-0.5">{featItem.note}</div>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  featItem.status === 'PASS' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                                  featItem.status === 'PARTIAL' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                                  'bg-red-500/20 text-red-400 border border-red-500/40'
                                }`}>
                                  {featItem.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 4 Senior MNC Persona Written Reviews */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider">
                          <Bot className="w-4 h-4 text-cyan-400" />
                          Senior MNC Persona Feedback
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Object.entries(item.engineer_feedback || {}).map(([persona, data]) => (
                            <div key={persona} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                              <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                                <span className="font-bold text-purple-400">{persona}</span>
                                <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-950">
                                  {data.score}/100
                                </span>
                              </div>
                              <p className="text-xs text-slate-300 leading-relaxed">{data.feedback}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}
