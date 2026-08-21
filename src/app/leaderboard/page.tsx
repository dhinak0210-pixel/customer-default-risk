'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Award, Trophy, ExternalLink, Code, Globe, Sparkles, Clock, Lock, CheckCircle2 } from 'lucide-react';

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [published, setPublished] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      setPublished(data.published !== false);
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        
        {/* LEADERBOARD HEADER */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-3 py-1 rounded-full">
            <Award className="w-4 h-4" />
            <span>Official Hackathon Leaderboard & Rankings</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
            Hackathon Live Rankings
          </h1>
          <p className="text-slate-400 text-sm sm:text-base">
            Evaluated across 7 dimensions by 4 Senior MNC AI Personas (Google, Amazon, Netflix, Microsoft) and Playwright live demo inspectors.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-400 border-t-transparent mb-4" />
            <p className="text-slate-400 text-sm">Loading official hackathon standings...</p>
          </div>
        ) : !published ? (
          <div className="py-20 text-center space-y-6 max-w-xl mx-auto bg-slate-900/60 border border-slate-800 rounded-3xl p-10 backdrop-blur-md">
            <Clock className="w-14 h-14 text-amber-400 mx-auto animate-pulse" />
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Results Coming Soon!</h2>
              <p className="text-slate-400 text-sm">
                The hackathon leaderboard is currently under review by our AI judging engine. Check back once results are published by the hackathon committee!
              </p>
            </div>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-16 text-slate-400 font-medium bg-slate-900/40 rounded-3xl border border-slate-800 p-8">
            No teams have been evaluated yet. Check back once evaluations begin in the Admin Panel!
          </div>
        ) : (
          <div className="space-y-12">
            
            {/* TOP 3 PODIUM */}
            {topThree.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                {topThree.map((item, idx) => {
                  const ranks = ['1st Place 🥇 Gold', '2nd Place 🥈 Silver', '3rd Place 🥉 Bronze'];
                  const glowBorders = [
                    'border-amber-400/50 shadow-amber-500/20 bg-gradient-to-b from-amber-950/30 to-slate-950',
                    'border-slate-300/40 shadow-slate-300/10 bg-gradient-to-b from-slate-900/40 to-slate-950',
                    'border-amber-700/40 shadow-amber-700/10 bg-gradient-to-b from-amber-950/20 to-slate-950'
                  ];

                  return (
                    <div
                      key={item.team_id}
                      className={`p-6 rounded-3xl border ${glowBorders[idx]} flex flex-col justify-between space-y-6 shadow-2xl relative overflow-hidden backdrop-blur-xl`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                            {ranks[idx]}
                          </span>
                          <span className="text-2xl font-extrabold text-amber-400 font-mono">
                            {item.final_score} <span className="text-xs text-slate-400 font-normal">/ 100</span>
                          </span>
                        </div>

                        <h3 className="text-2xl font-bold text-white">{item.team_name}</h3>
                        <p className="text-xs text-slate-400">Leader: <span className="text-slate-200 font-semibold">{item.leader_name}</span></p>

                        <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-cyan-400 font-bold uppercase block">{item.problem_category}</span>
                            {item.has_demo_bonus && (
                              <span className="text-[10px] font-bold text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-800">
                                🌟 Demo Bonus
                              </span>
                            )}
                          </div>
                          <span className="text-slate-200 font-medium line-clamp-1">{item.problem_title}</span>

                          {/* 3-ROUND SCORE BADGES */}
                          <div className="grid grid-cols-3 gap-1.5 pt-1 font-mono text-[10px] text-center border-t border-slate-800/60">
                            <div className="bg-slate-950 p-1 rounded border border-slate-800">
                              <span className="text-slate-500 block">R1 (20%)</span>
                              <span className="font-bold text-indigo-300">{item.r1_score ?? '—'}</span>
                            </div>
                            <div className="bg-slate-950 p-1 rounded border border-slate-800">
                              <span className="text-slate-500 block">R2 (30%)</span>
                              <span className="font-bold text-cyan-300">{item.r2_score ?? '—'}</span>
                            </div>
                            <div className="bg-slate-950 p-1 rounded border border-slate-800">
                              <span className="text-slate-500 block">R3 (50%)</span>
                              <span className="font-bold text-purple-300">{item.r3_score ?? '—'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-3 border-t border-slate-800/80">
                        <div className="flex items-center justify-between text-xs font-mono">
                          {item.demo_link ? (
                            <a href={item.demo_link} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline flex items-center space-x-1">
                              <Globe className="w-3.5 h-3.5" />
                              <span>Live Demo</span>
                            </a>
                          ) : (
                            <span className="text-slate-500 text-[10px]">No Demo URL</span>
                          )}
                          {item.github_url ? (
                            <a href={item.github_url} target="_blank" rel="noreferrer" className="text-purple-400 hover:underline flex items-center space-x-1">
                              <Code className="w-3.5 h-3.5" />
                              <span>GitHub Repo</span>
                            </a>
                          ) : (
                            <span className="text-slate-500 text-[10px]">Deliverables</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* STANDINGS TABLE */}
            <div className="bg-slate-900/80 rounded-3xl border border-slate-800 overflow-hidden backdrop-blur-md shadow-xl">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Full Leaderboard Standings ({leaderboard.length} Teams)</h2>
                <span className="text-xs text-slate-400">3-Round Weighted Evaluation (20% / 30% / 50%)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
                      <th className="p-4">Rank</th>
                      <th className="p-4">Team Name & Leader</th>
                      <th className="p-4">Problem Statement</th>
                      <th className="p-4 text-center">Round Scores (R1/R2/R3)</th>
                      <th className="p-4 text-center">Final Weighted Score</th>
                      <th className="p-4 text-right">Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-300">
                    {leaderboard.map((item) => (
                      <tr key={item.team_id} className="hover:bg-slate-900/60 transition-colors">
                        
                        <td className="p-4 font-mono font-extrabold text-sm text-white">
                          #{item.rank}
                        </td>

                        <td className="p-4">
                          <span className="font-bold text-white text-sm block">{item.team_name}</span>
                          <span className="text-slate-400 text-[11px]">Leader: {item.leader_name}</span>
                        </td>

                        <td className="p-4 max-w-xs">
                          <span className="font-semibold text-slate-200 block truncate">{item.problem_title}</span>
                          <span className="text-[10px] text-cyan-400">{item.problem_category}</span>
                        </td>

                        {/* ROUND SCORES */}
                        <td className="p-4 text-center font-mono">
                          <div className="flex items-center justify-center space-x-1.5 text-[11px]">
                            <span className="px-2 py-0.5 bg-indigo-950/80 border border-indigo-800/60 text-indigo-300 rounded" title="Round 1 Score (20%)">
                              R1: {item.r1_score ?? '—'}
                            </span>
                            <span className="px-2 py-0.5 bg-cyan-950/80 border border-cyan-800/60 text-cyan-300 rounded" title="Round 2 Score (30%)">
                              R2: {item.r2_score ?? '—'}
                            </span>
                            <span className="px-2 py-0.5 bg-purple-950/80 border border-purple-800/60 text-purple-300 rounded" title="Round 3 Score (50%)">
                              R3: {item.r3_score ?? '—'}
                            </span>
                          </div>
                        </td>

                        <td className="p-4 text-center font-mono font-extrabold text-base text-amber-400">
                          {item.final_score}
                        </td>

                        <td className="p-4 text-right space-x-3 font-mono text-xs">
                          {item.demo_link ? (
                            <a href={item.demo_link} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline inline-flex items-center space-x-1">
                              <Globe className="w-3.5 h-3.5" />
                              <span>Demo</span>
                            </a>
                          ) : (
                            <span className="text-slate-600 text-[10px]">No Demo</span>
                          )}
                          {item.github_url && (
                            <a href={item.github_url} target="_blank" rel="noreferrer" className="text-purple-400 hover:underline inline-flex items-center space-x-1">
                              <Code className="w-3.5 h-3.5" />
                              <span>Code</span>
                            </a>
                          )}
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}
