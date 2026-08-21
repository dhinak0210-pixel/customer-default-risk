import React from 'react';
import Link from 'next/link';
import { readDb } from '@/lib/jsonDb';
import { 
  Trophy, 
  Lock, 
  Sparkles, 
  Bot, 
  ArrowRight, 
  CheckCircle2, 
  Users,
  Code,
  BarChart3,
  Rocket,
  Award,
  Layers,
  ChevronRight
} from 'lucide-react';

export const revalidate = 0;

export default async function HomePage() {
  const db = readDb();
  const totalProblems = db.problem_statements.length;
  const openCount = db.problem_statements.filter(p => p.status === 'open').length;
  const takenCount = db.problem_statements.filter(p => p.status === 'taken').length;
  const registeredTeamsCount = db.teams.length;
  const featuredProblems = db.problem_statements.slice(0, 6);

  return (
    <div className="space-y-24 pb-20 overflow-hidden">
      
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 sm:pt-20 md:pt-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        
        {/* Ambient background glow effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-indigo-600/20 via-purple-600/20 to-cyan-500/10 blur-[130px] rounded-full pointer-events-none -z-10" />

        <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs sm:text-sm font-semibold mb-8 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>70 Teams • Exclusive Problem Locking • AI Senior Engineer Judging</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-5xl mx-auto leading-tight sm:leading-none">
          Data Analytics Hackathon
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto font-normal leading-relaxed">
          Lock exclusive data analytics challenge statements for your team, build high-impact solutions, and receive automated evaluation from our panel of senior AI engineer personas.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-xl shadow-indigo-600/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 group"
          >
            <Users className="w-5 h-5 text-indigo-200" />
            <span>Team Leader Login</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/problems"
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-bold text-slate-200 bg-slate-900/80 hover:bg-slate-800 border border-slate-700 hover:border-slate-500 transition-all flex items-center justify-center space-x-2"
          >
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Browse Problem Statements</span>
          </Link>
        </div>

        {/* STATS BANNER */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 p-6 glass-panel rounded-2xl max-w-5xl mx-auto border border-slate-800 shadow-2xl">
          <div className="text-center p-3">
            <div className="text-3xl font-extrabold text-white font-mono">{totalProblems}</div>
            <div className="text-xs text-slate-400 mt-1 font-medium">Total Problem Statements</div>
          </div>
          <div className="text-center p-3 border-l border-slate-800/60">
            <div className="text-3xl font-extrabold text-emerald-400 font-mono">{openCount}</div>
            <div className="text-xs text-slate-400 mt-1 font-medium">Open & Available</div>
          </div>
          <div className="text-center p-3 border-l border-slate-800/60">
            <div className="text-3xl font-extrabold text-rose-400 font-mono">{takenCount}</div>
            <div className="text-xs text-slate-400 mt-1 font-medium">Exclusively Locked</div>
          </div>
          <div className="text-center p-3 border-l border-slate-800/60">
            <div className="text-3xl font-extrabold text-purple-400 font-mono">{registeredTeamsCount} / 70</div>
            <div className="text-xs text-slate-400 mt-1 font-medium">Teams Registered</div>
          </div>
        </div>

      </section>

      {/* 2. HOW IT WORKS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-950/60 border border-indigo-800/40 px-3 py-1 rounded-full">
            Simple 4-Step Process
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mt-4">
            How It Works
          </h2>
          <p className="text-slate-400 text-base max-w-2xl mx-auto mt-3">
            From team registration to AI-ranked leaderboard results in four seamless steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* STEP 1 */}
          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4 relative group hover:border-indigo-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-extrabold text-lg">
              1
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">
              Register Team
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Create a Team Leader account with your team name, email, and member roster. Leader manages all team operations.
            </p>
          </div>

          {/* STEP 2 */}
          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4 relative group hover:border-purple-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 font-extrabold text-lg">
              2
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-purple-300 transition-colors">
              Pick Exclusive Problem
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Browse 75 data analytics challenges and lock one exclusively. Once locked, no other team can select it.
            </p>
          </div>

          {/* STEP 3 */}
          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4 relative group hover:border-cyan-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-extrabold text-lg">
              3
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
              Submit Project
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Build your solution, upload code to GitHub, launch your live web demo, and submit project links & documentation.
            </p>
          </div>

          {/* STEP 4 */}
          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4 relative group hover:border-emerald-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-extrabold text-lg">
              4
            </div>
            <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">
              Get AI-Ranked Results
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Playwright tests live demo responsiveness while AI Senior Engineer Personas grade datasets, architecture, and code.
            </p>
          </div>

        </div>
      </section>

      {/* 3. PROBLEM STATEMENTS PREVIEW SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
              Exclusive Challenges
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
              Problem Statements Preview
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Select any available problem statement after logging in with your Team Leader account.
            </p>
          </div>
          <Link 
            href="/problems" 
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600/80 hover:bg-indigo-500 border border-indigo-500/50 transition-all flex items-center space-x-1.5 shrink-0"
          >
            <span>View All {totalProblems} Statements</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProblems.map((prob) => (
            <div key={prob.id} className="glass-card p-6 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-1 rounded-md">
                    {prob.category}
                  </span>
                  {prob.status === 'open' ? (
                    <span className="badge-open px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Open</span>
                    </span>
                  ) : (
                    <span className="badge-locked px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center space-x-1">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
                  {prob.title}
                </h3>
                <p className="text-slate-400 text-xs mt-2 line-clamp-3 leading-relaxed">
                  {prob.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-amber-400 font-semibold">{prob.prize}</span>
                <Link
                  href="/problems"
                  className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1"
                >
                  <span>Lock or View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
