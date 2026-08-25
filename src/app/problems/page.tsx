'use client';

import React, { useState, useEffect } from 'react';
import { Compass, Search, Filter, Lock, CheckCircle2, Award, ExternalLink, ShieldAlert, Sparkles, Check, X, Layers, Code, Zap, Users } from 'lucide-react';
import Link from 'next/link';

interface Problem {
  id: string;
  title: string;
  category: string;
  description: string;
  dataset_link: string;
  prize: string;
  status: 'open' | 'taken';
  taken_by_team_id?: string | null;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  business_context?: string;
  challenge?: string;
  deliverables?: string;
  stack?: string;
  evaluation_rubric?: string;
  teams_count?: number;
  max_capacity?: number;
  is_full?: boolean;
}

export default function ProblemsPage() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');

  const [currentTeam, setCurrentTeam] = useState<any>(null);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [locking, setLocking] = useState(false);
  const [lockStatusMsg, setLockStatusMsg] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    fetchProblems();
    const stored = localStorage.getItem('hackathon_team');
    if (stored) {
      try {
        setCurrentTeam(JSON.parse(stored));
      } catch (e) {}
    }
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
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                          p.description.toLowerCase().includes(search.toLowerCase()) ||
                          p.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || 
                          (statusFilter === 'OPEN' && !p.is_full) ||
                          (statusFilter === 'TAKEN' && p.is_full);
    const matchesDifficulty = difficultyFilter === 'ALL' || p.difficulty === difficultyFilter;
    return matchesSearch && matchesCategory && matchesStatus && matchesDifficulty;
  });

  const handleLockProblem = async (problemId: string) => {
    if (!currentTeam) {
      alert("Please login as a Team Leader to select a problem statement!");
      window.location.href = '/login';
      return;
    }

    setLocking(true);
    setLockStatusMsg(null);

    try {
      const res = await fetch('/api/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: currentTeam.id,
          problem_id: problemId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setLockStatusMsg({ type: 'error', msg: data.error || 'Failed to lock problem statement.' });
      } else {
        setLockStatusMsg({ type: 'success', msg: `Successfully locked "${data.problem.title}" for Team ${currentTeam.team_name}!` });
        const updatedTeam = { ...currentTeam, problem_statement_id: problemId };
        localStorage.setItem('hackathon_team', JSON.stringify(updatedTeam));
        setCurrentTeam(updatedTeam);
        fetchProblems();
        if (selectedProblem) setSelectedProblem(null);
      }
    } catch (e: any) {
      setLockStatusMsg({ type: 'error', msg: 'Network error trying to lock problem.' });
    } finally {
      setLocking(false);
    }
  };

  const getDifficultyBadge = (diff?: string) => {
    switch (diff) {
      case 'Beginner':
        return <span className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Beginner</span>;
      case 'Advanced':
        return <span className="bg-rose-950/80 border border-rose-500/40 text-rose-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Advanced</span>;
      case 'Intermediate':
      default:
        return <span className="bg-amber-950/80 border border-amber-500/40 text-amber-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Intermediate</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/60 p-8 rounded-3xl border border-slate-800 backdrop-blur-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
            <Compass className="w-4 h-4" />
            <span>{problems.length > 0 ? `${problems.length} Curated` : 'Curated'} Data-Analytics Challenges • Up to 4 Teams per Problem</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            {problems.length > 0 ? `${problems.length} Data Analytics Challenges` : 'Data Analytics Challenges'}
          </h1>
          <p className="text-slate-400 text-sm max-w-2xl">
            Each problem statement can be selected by <span className="text-white font-semibold">up to 4 teams</span>. Reserve your slot early!
          </p>
        </div>

        {currentTeam && (
          <div className="glass-card p-4 rounded-xl border border-indigo-500/30 flex items-center space-x-3 shrink-0">
            <div className="w-10 h-10 rounded-lg bg-indigo-600/20 flex items-center justify-center text-indigo-400 font-bold">
              {currentTeam.team_name.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Logged in as Leader</span>
              <span className="text-sm font-bold text-white block">{currentTeam.team_name}</span>
            </div>
          </div>
        )}
      </div>

      {/* FILTER BAR */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        
        {/* Search */}
        <div className="md:col-span-2 relative">
          <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search titles, keywords, algorithms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Category / Track */}
        <div className="relative">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors appearance-none cursor-pointer"
          >
            <option value="ALL">All Tracks ({categories.length})</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <Filter className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Difficulty */}
        <div className="relative">
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors appearance-none cursor-pointer"
          >
            <option value="ALL">All Difficulties</option>
            <option value="Beginner">Beginner Level</option>
            <option value="Intermediate">Intermediate Level</option>
            <option value="Advanced">Advanced Level</option>
          </select>
          <Filter className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Status */}
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors appearance-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open (Slots Available)</option>
            <option value="TAKEN">Full (4/4 Teams)</option>
          </select>
          <Filter className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

      </div>

      {/* LOCK NOTIFICATION */}
      {lockStatusMsg && (
        <div className={`p-4 rounded-xl text-sm font-medium flex items-center space-x-2 border ${
          lockStatusMsg.type === 'success' 
            ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40' 
            : 'bg-rose-950/40 text-rose-300 border-rose-500/40'
        }`}>
          {lockStatusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{lockStatusMsg.msg}</span>
        </div>
      )}

      {/* PROBLEMS LIST GRID */}
      {loading ? (
        <div className="text-center py-20 text-slate-400 font-medium">Loading problem statements...</div>
      ) : filteredProblems.length === 0 ? (
        <div className="text-center py-20 text-slate-400 font-medium bg-slate-900/40 rounded-2xl border border-slate-800">
          No problem statements match your current search/filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProblems.map((prob) => {
            const isTakenByCurrentTeam = currentTeam && currentTeam.problem_statement_id === prob.id;
            const teamsCount = prob.teams_count || 0;
            const maxCap = prob.max_capacity || 4;
            const isFull = prob.is_full || teamsCount >= maxCap;

            return (
              <div
                key={prob.id}
                className={`glass-card p-6 rounded-2xl border flex flex-col justify-between space-y-4 transition-all hover:shadow-xl ${
                  isTakenByCurrentTeam 
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-950/20' 
                    : isFull 
                    ? 'border-slate-800 opacity-75' 
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-1 rounded-md truncate max-w-[160px]">
                      {prob.category}
                    </span>

                    <div className="flex items-center space-x-2 shrink-0">
                      {getDifficultyBadge(prob.difficulty)}
                      {isTakenByCurrentTeam ? (
                        <span className="bg-indigo-500/20 border border-indigo-500/50 text-indigo-300 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1">
                          <Check className="w-3 h-3 text-indigo-400" />
                          <span>Mine</span>
                        </span>
                      ) : isFull ? (
                        <span className="bg-rose-950/80 border border-rose-500/40 text-rose-300 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center space-x-1">
                          <Lock className="w-3 h-3" />
                          <span>4/4 Full</span>
                        </span>
                      ) : (
                        <span className="bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center space-x-1">
                          <Users className="w-3 h-3" />
                          <span>{teamsCount}/{maxCap} Teams</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 
                    onClick={() => setSelectedProblem(prob)}
                    className="text-base font-bold text-white leading-snug cursor-pointer hover:text-indigo-300 transition-colors line-clamp-2"
                  >
                    {prob.title}
                  </h3>

                  <p className="text-slate-400 text-xs leading-relaxed line-clamp-3">
                    {prob.description}
                  </p>

                  <div className="pt-1 flex items-center justify-between">
                    <a
                      href={prob.dataset_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-mono inline-flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Dataset</span>
                    </a>

                    <button
                      onClick={() => setSelectedProblem(prob)}
                      className="text-xs text-slate-300 hover:text-white font-semibold underline underline-offset-4"
                    >
                      View Full Brief & Rubric →
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Award Pool</span>
                    <span className="text-sm font-bold text-amber-400">{prob.prize}</span>
                  </div>

                  {!isFull ? (
                    <button
                      onClick={() => handleLockProblem(prob.id)}
                      disabled={locking}
                      className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg shadow-md shadow-indigo-600/20 transition-all flex items-center space-x-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{locking ? 'Locking...' : isTakenByCurrentTeam ? 'Re-select' : `Lock (${maxCap - teamsCount} slots)`}</span>
                    </button>
                  ) : isTakenByCurrentTeam ? (
                    <span className="text-xs font-semibold text-indigo-400 flex items-center space-x-1">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Locked to You</span>
                    </span>
                  ) : (
                    <button
                      disabled
                      className="px-3.5 py-1.5 text-xs font-semibold text-slate-500 bg-slate-900 border border-slate-800 rounded-lg cursor-not-allowed flex items-center space-x-1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Capacity Full</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* DETAIL MODAL */}
      {selectedProblem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            
            {/* Close Button */}
            <button
              onClick={() => setSelectedProblem(null)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-3 py-1 rounded-md">
                  {selectedProblem.category}
                </span>
                {getDifficultyBadge(selectedProblem.difficulty)}
                <span className="text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-3 py-1 rounded-md">
                  {selectedProblem.prize} Pool
                </span>
                <span className="text-xs font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/50 px-3 py-1 rounded-md">
                  Slots: {selectedProblem.teams_count || 0} / 4 Teams
                </span>
              </div>

              <h2 className="text-2xl font-extrabold text-white">
                {selectedProblem.title}
              </h2>
            </div>

            {/* Detailed Brief Content */}
            <div className="space-y-4 text-sm text-slate-300">
              
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-1">
                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Compass className="w-4 h-4 text-indigo-400" />
                  <span>Business Context & Why It Matters</span>
                </h4>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {selectedProblem.business_context || selectedProblem.description.split('\n\n')[0]}
                </p>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-1">
                <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <span>Challenge & What Team Must Build</span>
                </h4>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {selectedProblem.challenge || selectedProblem.description}
                </p>
              </div>

              {selectedProblem.deliverables && (
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-1">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>Expected Deliverables for Demo</span>
                  </h4>
                  <p className="text-slate-300 text-sm leading-relaxed">{selectedProblem.deliverables}</p>
                </div>
              )}

              {selectedProblem.stack && (
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-1">
                  <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Code className="w-4 h-4 text-purple-400" />
                    <span>Recommended Toolset</span>
                  </h4>
                  <p className="text-slate-300 text-sm leading-relaxed font-mono">{selectedProblem.stack}</p>
                </div>
              )}

              {selectedProblem.evaluation_rubric && (
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-1">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Weighted Evaluation Rubric</span>
                  </h4>
                  <p className="text-slate-300 text-sm leading-relaxed font-mono">{selectedProblem.evaluation_rubric}</p>
                </div>
              )}

              <div className="pt-2">
                <a
                  href={selectedProblem.dataset_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 text-indigo-400 hover:text-indigo-300 font-bold"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Download / Inspect Dataset Benchmark</span>
                </a>
              </div>

            </div>

            {/* Modal Footer Lock Action */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => setSelectedProblem(null)}
                className="px-5 py-2.5 text-xs font-bold text-slate-400 hover:text-white bg-slate-800 rounded-xl"
              >
                Close Brief
              </button>

              {!selectedProblem.is_full ? (
                <button
                  onClick={() => handleLockProblem(selectedProblem.id)}
                  disabled={locking}
                  className="px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 rounded-xl shadow-lg shadow-indigo-600/30 flex items-center space-x-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>{locking ? 'Locking...' : `Lock Slot (${4 - (selectedProblem.teams_count || 0)} left)`}</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-slate-500 flex items-center space-x-1">
                  <Lock className="w-4 h-4" />
                  <span>Capacity Full (4/4 Teams)</span>
                </span>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
