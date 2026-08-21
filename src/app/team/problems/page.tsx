'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Compass, 
  Search, 
  Filter, 
  Lock, 
  CheckCircle2, 
  ExternalLink, 
  ShieldAlert, 
  Sparkles, 
  Check,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Users
} from 'lucide-react';

interface Problem {
  id: string;
  title: string;
  category: string;
  description: string;
  dataset_link: string;
  prize: string;
  status: 'open' | 'taken';
  taken_by_team_id?: string | null;
  teams_count?: number;
  max_capacity?: number;
  is_full?: boolean;
}

export default function TeamProblemsSelectionPage() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showOnlyOpen, setShowOnlyOpen] = useState(true);

  const [currentTeam, setCurrentTeam] = useState<any>(null);
  const [lockingId, setLockingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_team');
    if (stored) {
      try {
        setCurrentTeam(JSON.parse(stored));
      } catch (e) {}
    }
    fetchProblems();
  }, []);

  const fetchProblems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/problems');
      const data = await res.json();
      if (data.problems) {
        setProblems(data.problems);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const categories = Array.from(new Set(problems.map(p => p.category))).filter(Boolean);

  const filteredProblems = problems.filter(p => {
    const matchesSearch = 
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    
    const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
    const matchesOpenOnly = !showOnlyOpen || !p.is_full || (currentTeam && currentTeam.problem_statement_id === p.id);

    return matchesSearch && matchesCategory && matchesOpenOnly;
  });

  const handleSelectProblem = async (problem: Problem) => {
    if (!currentTeam) {
      alert('Please log in as a Team Leader to select a problem statement!');
      window.location.href = '/login';
      return;
    }

    if (currentTeam.submission_status === 'submitted' || currentTeam.submission_status === 'evaluated') {
      setStatusMsg({
        type: 'error',
        msg: 'Your team has already submitted your project. Problem statement selection is permanently locked.'
      });
      return;
    }

    const confirmMsg = `Are you sure you want to select "${problem.title}" for Team ${currentTeam.team_name}?`;
    if (!confirm(confirmMsg)) return;

    setLockingId(problem.id);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: currentTeam.id,
          problem_id: problem.id
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: 'error',
          msg: data.error || 'This problem statement has reached its maximum capacity of 4 teams.'
        });
      } else {
        setStatusMsg({
          type: 'success',
          msg: `Successfully assigned "${data.problem.title}" to Team ${currentTeam.team_name}!`
        });

        const updatedTeam = { 
          ...currentTeam, 
          problem_statement_id: problem.id,
          problem_title: data.problem.title 
        };
        localStorage.setItem('hackathon_team', JSON.stringify(updatedTeam));
        setCurrentTeam(updatedTeam);
        fetchProblems();
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        msg: 'Network error while attempting to lock problem statement.'
      });
    } finally {
      setLockingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/80 p-8 rounded-3xl border border-indigo-500/30 backdrop-blur-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Top 20 Curated Challenges • Max 4 Teams per Problem</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Select Problem Statement</h1>
          <p className="text-slate-400 text-sm max-w-2xl">
            Choose your team&apos;s hackathon challenge. Each statement can be claimed by <span className="text-white font-semibold">up to 4 teams</span>.
          </p>
        </div>

        {currentTeam ? (
          <div className="glass-card p-4 rounded-2xl border border-indigo-500/40 flex items-center space-x-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-indigo-300 font-bold text-sm">
              {currentTeam.team_name.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <span className="text-[10px] text-indigo-300 uppercase tracking-wider block font-semibold">Active Team Leader</span>
              <span className="text-sm font-bold text-white block">{currentTeam.team_name}</span>
            </div>
          </div>
        ) : (
          <Link
            href="/login"
            className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shrink-0"
          >
            Team Leader Sign In Required
          </Link>
        )}
      </div>

      {/* SEARCH AND TOGGLE FILTER BAR */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search open problems by title, domain, or model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Categories ({categories.length})</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end">
          <button
            onClick={() => setShowOnlyOpen(!showOnlyOpen)}
            className={`w-full py-3 px-4 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center space-x-2 ${
              showOnlyOpen 
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40' 
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{showOnlyOpen ? 'Showing Available Only (Hidden Full)' : 'Showing All (Open & Full)'}</span>
          </button>
        </div>

      </div>

      {/* NOTIFICATION FEEDBACK */}
      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs font-medium flex items-center space-x-2 border ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50' 
            : 'bg-rose-950/80 text-rose-300 border-rose-500/50'
        }`}>
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{statusMsg.msg}</span>
        </div>
      )}

      {/* PROBLEM STATEMENTS GRID */}
      {loading ? (
        <div className="text-center py-20 text-slate-400 font-medium">
          Loading available problem statements...
        </div>
      ) : filteredProblems.length === 0 ? (
        <div className="text-center py-20 text-slate-400 space-y-2 glass-panel rounded-3xl border border-slate-800">
          <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
          <p className="text-sm font-semibold">No open problem statements match your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProblems.map((prob) => {
            const isTakenByMyTeam = currentTeam && currentTeam.problem_statement_id === prob.id;
            const teamsCount = prob.teams_count || 0;
            const maxCap = prob.max_capacity || 4;
            const isFull = prob.is_full || teamsCount >= maxCap;

            return (
              <div
                key={prob.id}
                className={`glass-panel p-6 rounded-3xl border flex flex-col justify-between space-y-4 transition-all ${
                  isTakenByMyTeam 
                    ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-950/30' 
                    : isFull
                    ? 'border-slate-800/60 opacity-60'
                    : 'border-slate-800 hover:border-indigo-500/40'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-md">
                      {prob.category}
                    </span>

                    {isTakenByMyTeam ? (
                      <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1">
                        <Check className="w-3 h-3 text-indigo-400" />
                        <span>Your Selection</span>
                      </span>
                    ) : isFull ? (
                      <span className="bg-rose-950/80 text-rose-300 border border-rose-800/60 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1">
                        <Lock className="w-3 h-3 text-rose-400" />
                        <span>4/4 Full</span>
                      </span>
                    ) : (
                      <span className="bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1">
                        <Users className="w-3 h-3 text-cyan-400" />
                        <span>{teamsCount}/{maxCap} Teams</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-white leading-snug">
                    {prob.title}
                  </h3>

                  <p className="text-slate-300 text-xs leading-relaxed line-clamp-4">
                    {prob.description}
                  </p>

                  {prob.dataset_link && (
                    <div className="pt-1">
                      <a
                        href={prob.dataset_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-indigo-400 hover:underline inline-flex items-center space-x-1 font-mono"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Benchmark Dataset</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* CARD FOOTER */}
                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Award Pool</span>
                    <span className="text-sm font-bold text-amber-400 font-mono">{prob.prize}</span>
                  </div>

                  {isTakenByMyTeam ? (
                    <span className="text-xs font-bold text-indigo-400 flex items-center space-x-1">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Assigned to You</span>
                    </span>
                  ) : !isFull ? (
                    <button
                      onClick={() => handleSelectProblem(prob)}
                      disabled={lockingId === prob.id}
                      className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl shadow-md shadow-indigo-600/30 transition-all flex items-center space-x-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{lockingId === prob.id ? 'Selecting...' : 'Select Problem'}</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 font-medium">Capacity Full</span>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
