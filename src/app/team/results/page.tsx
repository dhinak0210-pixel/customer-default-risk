'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { 
  Trophy, 
  Award, 
  Sparkles, 
  Clock, 
  Lock, 
  CheckCircle2, 
  BarChart3, 
  Bot, 
  FileCode, 
  ExternalLink, 
  GitBranch, 
  ShieldAlert,
  ArrowRight,
  Medal,
  PartyPopper
} from 'lucide-react';

export default function TeamResultsPage() {
  const [team, setTeam] = useState<any>(null);
  const [published, setPublished] = useState<boolean>(false);
  const [teamResult, setTeamResult] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_team');
    if (stored) {
      try {
        setTeam(JSON.parse(stored));
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    if (!team) return;

    const fetchResults = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();

        setPublished(data.published || false);

        if (data.published && Array.isArray(data.leaderboard)) {
          const myResult = data.leaderboard.find((item: any) => item.team_id === team.id);
          if (myResult) {
            setTeamResult(myResult);
          }
        }
      } catch (e) {
        console.error('Failed to fetch team results:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [team]);

  if (!team) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="text-center bg-slate-900/60 border border-slate-800 p-8 rounded-2xl max-w-md w-full">
            <Lock className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white">Leader Authentication Required</h2>
            <p className="text-slate-400 text-sm mt-2 mb-6">Please log in to view your team's hackathon evaluation results.</p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-sm transition shadow-lg"
            >
              Log In to Team Account
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {loading ? (
          <div className="py-24 text-center">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-cyan-500 border-t-transparent mb-4" />
            <p className="text-slate-400 text-sm">Checking hackathon results publication status...</p>
          </div>
        ) : !published ? (
          /* UNPUBLISHED STATE: RESULTS COMING SOON */
          <div className="py-16 text-center space-y-8 max-w-2xl mx-auto">
            <div className="relative inline-block">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-purple-500/20 border border-cyan-500/30 flex items-center justify-center mx-auto shadow-2xl">
                <Clock className="w-12 h-12 text-cyan-400 animate-pulse" />
              </div>
            </div>

            <div className="space-y-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
                Phase 4: AI Evaluation & Review Underway
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Results Coming Soon!
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                The 7-Factor AI Judge Engine and Playwright live functional testers are currently evaluating all team submissions. Official results and rank placements will be published shortly by the hackathon committee.
              </p>
            </div>

            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl backdrop-blur-md text-left space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                What to expect when results are published:
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Your team's official rank position and total final score (0–100).
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Full 7-Factor breakdown (Embeddings match, ML, Demo execution, Business impact, Code).
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Written reviews from 4 Senior MNC AI Personas (Google, Amazon, Netflix, Microsoft).
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Playwright headless browser feature checklist report & screenshots.
                </li>
              </ul>
            </div>

            <Link
              href="/team/dashboard"
              className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-semibold hover:underline"
            >
              Return to Team Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : !teamResult ? (
          /* PUBLISHED BUT NO RESULT FOR THIS TEAM */
          <div className="py-16 text-center bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-4 max-w-xl mx-auto">
            <ShieldAlert className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="text-xl font-bold text-white">Evaluation Pending</h2>
            <p className="text-slate-300 text-sm">
              Your team "{team.team_name}" submission has not been evaluated yet or was not submitted prior to the deadline.
            </p>
            <Link
              href="/team/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
            >
              Back to Dashboard
            </Link>
          </div>
        ) : (
          /* PUBLISHED & TEAM RESULT READY */
          <div className="space-y-8">
            
            {/* WINNER CELEBRATION HEADER CARD */}
            <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-purple-500/20 border border-amber-500/40 backdrop-blur-xl relative overflow-hidden text-center sm:text-left shadow-2xl">
              <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                    <PartyPopper className="w-4 h-4" /> Official Hackathon Evaluation Result
                  </span>

                  <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                    {team.team_name}
                  </h1>

                  <p className="text-slate-300 text-sm sm:text-base">
                    Problem Statement: <strong className="text-cyan-400">{teamResult.problem_title}</strong>
                  </p>
                </div>

                {/* POSITION HIGHLIGHT BADGE */}
                <div className="flex flex-col items-center justify-center p-6 bg-slate-950/80 rounded-2xl border border-amber-400/50 min-w-[200px] shadow-xl">
                  <div className="text-4xl mb-1">
                    {teamResult.rank === 1 ? '🥇' : teamResult.rank === 2 ? '🥈' : teamResult.rank === 3 ? '🥉' : '🏆'}
                  </div>
                  <div className="text-2xl font-extrabold text-white">Rank #{teamResult.rank}</div>
                  <div className="text-xs text-amber-400 font-bold uppercase tracking-wider mt-0.5">
                    {teamResult.rank === 1 ? 'Gold Medal Winner' :
                     teamResult.rank === 2 ? 'Silver Medal Winner' :
                     teamResult.rank === 3 ? 'Bronze Medal Winner' :
                     `Top Finalist (${teamResult.final_score}/100)`}
                  </div>
                </div>
              </div>

              {/* Certificate Download Button */}
              <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-400">
                  Verified by 7-Factor AI Judge Engine & Playwright Functional Audit.
                </div>
                <Link
                  href={`/certificate/${team.id}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-sm transition shadow-lg active:scale-95"
                >
                  <Medal className="w-4 h-4" />
                  View & Download Official Certificate
                </Link>
              </div>
            </div>

            {/* 3-ROUND WEIGHTED EVALUATION SCORECARD */}
            <div className="bg-slate-900/80 p-6 sm:p-8 rounded-2xl border border-slate-800 space-y-6 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-cyan-400" />
                    3-Round Evaluation Matrix & Combined Score ({teamResult.final_score}/100)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Final Score = (Round 1 × 20%) + (Round 2 × 30%) + (Round 3 × 50%) + Optional Live Demo Bonus
                  </p>
                </div>
              </div>

              {/* 3 ROUNDS CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* ROUND 1 */}
                <div className="p-4 bg-slate-950 rounded-xl border border-indigo-900/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-indigo-400 font-bold">Round 1 (20% Weight)</span>
                    <span className="text-xs font-bold text-white bg-indigo-950 px-2 py-0.5 rounded">
                      {teamResult.r1_score ?? 0} / 100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Problem Understanding & Architecture Proposal</p>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Weighted Contribution: <strong className="text-indigo-300">+{((teamResult.r1_score || 0) * 0.20).toFixed(1)} pts</strong>
                  </div>
                </div>

                {/* ROUND 2 */}
                <div className="p-4 bg-slate-950 rounded-xl border border-cyan-900/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-cyan-400 font-bold">Round 2 (30% Weight)</span>
                    <span className="text-xs font-bold text-white bg-cyan-950 px-2 py-0.5 rounded">
                      {teamResult.r2_score ?? 0} / 100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Midway Implementation & Completion ({teamResult.r2_completion_percent || 0}%)</p>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Weighted Contribution: <strong className="text-cyan-300">+{((teamResult.r2_score || 0) * 0.30).toFixed(1)} pts</strong>
                  </div>
                </div>

                {/* ROUND 3 */}
                <div className="p-4 bg-slate-950 rounded-xl border border-purple-900/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-purple-400 font-bold">Round 3 (50% Weight)</span>
                    <span className="text-xs font-bold text-white bg-purple-950 px-2 py-0.5 rounded">
                      {teamResult.r3_score ?? 0} / 100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Final Deliverables & Output Repository</p>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Weighted Contribution: <strong className="text-purple-300">+{((teamResult.r3_score || 0) * 0.50).toFixed(1)} pts</strong>
                  </div>
                </div>
              </div>

              {/* DETAILED AGENT SCORES */}
              <div className="pt-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">Agent Panel Score Breakdown</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(teamResult.agent_scores || {}).map(([factor, score]: [string, any]) => (
                    <div key={factor} className="space-y-1.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">{factor}</span>
                        <span className="text-cyan-400 font-bold">{score}/100</span>
                      </div>
                      <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(0, Number(score)))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* PLAYWRIGHT DEMO FEATURE REPORT */}
            {teamResult.demo_checklist && teamResult.demo_checklist.length > 0 && (
              <div className="bg-slate-900/80 p-6 sm:p-8 rounded-2xl border border-slate-800 space-y-4 backdrop-blur-md">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-emerald-400" />
                  Playwright Automated Live Demo Audit
                </h3>

                <div className="space-y-2.5">
                  {teamResult.demo_checklist.map((item: any, i: number) => (
                    <div key={i} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-4 text-xs">
                      <div>
                        <div className="font-bold text-slate-200 text-sm">{item.feature}</div>
                        <div className="text-slate-400 mt-1">{item.note}</div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                        item.status === 'PASS' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                        item.status === 'PARTIAL' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                        'bg-red-500/20 text-red-400 border border-red-500/40'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4 SENIOR MNC PERSONA REVIEWS */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-purple-400" />
                Senior MNC Engineer Persona Written Reviews
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(teamResult.engineer_feedback || {}).map(([persona, data]: [string, any]) => (
                  <div key={persona} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-md space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <span className="font-bold text-cyan-400 text-sm">{persona}</span>
                      <span className="font-bold text-white px-2.5 py-1 rounded-lg bg-slate-950 text-xs">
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

      </main>
    </div>
  );
}
