'use client';

import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Lock, 
  ExternalLink, 
  ShieldAlert, 
  Bot, 
  Edit3, 
  Award,
  RefreshCw,
  Search,
  Eye,
  Download,
  PlusCircle,
  Trash2,
  FileText,
  Users,
  Sliders,
  RotateCcw,
  UserPlus,
  Plus,
  Layers,
  BarChart3,
  Send,
  MoreVertical,
  Check,
  Zap,
  Globe
} from 'lucide-react';

export default function AdminPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('dhina7250@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'teams' | 'problems'>('teams');
  const [teams, setTeams] = useState<any[]>([]);
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [evaluatingTeamId, setEvaluatingTeamId] = useState<string | null>(null);
  const [evaluatingAll, setEvaluatingAll] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [resettingData, setResettingData] = useState(false);
  const [search, setSearch] = useState('');
  const [demoFilter, setDemoFilter] = useState<'all' | 'live' | 'failed' | 'verified'>('all');
  const [showToolsMenu, setShowToolsMenu] = useState(false);

  // Add Team Modal State
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newLeaderEmail, setNewLeaderEmail] = useState('');
  const [newTeamPassword, setNewTeamPassword] = useState('');
  const [addTeamLoading, setAddTeamLoading] = useState(false);
  const [addTeamError, setAddTeamError] = useState('');

  // Add Problem Statement Modal State
  const [showAddProblemModal, setShowAddProblemModal] = useState(false);
  const [newProblemTitle, setNewProblemTitle] = useState('');
  const [newProblemCategory, setNewProblemCategory] = useState('Data Analytics');
  const [newProblemDescription, setNewProblemDescription] = useState('');
  const [newProblemDataset, setNewProblemDataset] = useState('');
  const [newProblemPrize, setNewProblemPrize] = useState('₹35,000 / $420');
  const [addProblemLoading, setAddProblemLoading] = useState(false);
  const [addProblemError, setAddProblemError] = useState('');

  // Scorecard inspection modal
  const [inspectTeam, setInspectTeam] = useState<any | null>(null);

  // Score override input
  const [overrideScore, setOverrideScore] = useState<string>('');
  const [overrideRank, setOverrideRank] = useState<string>('');
  const [overrideMsg, setOverrideMsg] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_admin') || localStorage.getItem('hackathon_team');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.is_admin === true || parsed.email === 'dhina7250@gmail.com' || parsed.leader_email === 'dhina7250@gmail.com') {
          setIsAdmin(true);
          fetchTeams();
          fetchProblems();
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
        fetchTeams();
        fetchProblems();
      }
    } catch (err: any) {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/teams');
      const data = await res.json();
      if (data.teams) {
        setTeams(data.teams);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchProblems = async () => {
    try {
      const res = await fetch('/api/admin/problems');
      const data = await res.json();
      if (data.problems) {
        setProblems(data.problems);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddTeamLoading(true);
    setAddTeamError('');

    try {
      const res = await fetch('/api/admin/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_name: newTeamName,
          leader_name: newLeaderName,
          leader_email: newLeaderEmail,
          password: newTeamPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setAddTeamError(data.error || 'Failed to create team.');
      } else {
        setShowAddTeamModal(false);
        setNewTeamName('');
        setNewLeaderName('');
        setNewLeaderEmail('');
        setNewTeamPassword('');
        fetchTeams();
        alert(`Team "${data.team.team_name}" provisioned successfully! Credentials assigned.`);
      }
    } catch (e: any) {
      setAddTeamError('Network error. Please try again.');
    } finally {
      setAddTeamLoading(false);
    }
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (!confirm(`Are you sure you want to delete team "${teamName}"? This action cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/admin/teams?team_id=${teamId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchTeams();
        fetchProblems();
      } else {
        alert(data.error || 'Failed to delete team.');
      }
    } catch (e) {
      alert('Error deleting team.');
    }
  };

  const handleCreateProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddProblemLoading(true);
    setAddProblemError('');

    try {
      const res = await fetch('/api/admin/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newProblemTitle,
          category: newProblemCategory,
          description: newProblemDescription,
          dataset_link: newProblemDataset,
          prize: newProblemPrize
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setAddProblemError(data.error || 'Failed to create problem statement.');
      } else {
        setShowAddProblemModal(false);
        setNewProblemTitle('');
        setNewProblemDescription('');
        setNewProblemDataset('');
        fetchProblems();
        alert(`Problem statement "${data.problem.title}" created successfully!`);
      }
    } catch (e: any) {
      setAddProblemError('Network error. Please try again.');
    } finally {
      setAddProblemLoading(false);
    }
  };

  const handleDeleteProblem = async (problemId: string, problemTitle: string) => {
    if (!confirm(`Are you sure you want to delete problem statement "${problemTitle}"?`)) return;

    try {
      const res = await fetch(`/api/admin/problems?id=${problemId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchProblems();
        fetchTeams();
      } else {
        alert(data.error || 'Failed to delete problem statement.');
      }
    } catch (e) {
      alert('Error deleting problem statement.');
    }
  };

  const handleDeleteAllProblems = async () => {
    if (!confirm('⚠️ CRITICAL WARNING: Are you sure you want to delete ALL problem statements in the system? This action is permanent.')) return;
    if (prompt('Type "DELETE ALL PROBLEMS" to confirm:') !== 'DELETE ALL PROBLEMS') {
      alert('Batch deletion cancelled. Confirmation phrase did not match.');
      return;
    }

    try {
      const res = await fetch('/api/admin/problems?mode=all', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Successfully deleted all ${data.count} problem statements.`);
        fetchProblems();
        fetchTeams();
      } else {
        alert(data.error || 'Failed to delete all problem statements.');
      }
    } catch (e) {
      alert('Error performing batch deletion of problem statements.');
    }
  };

  const handleDeleteAllTeams = async () => {
    if (!confirm('⚠️ CRITICAL WARNING: Are you sure you want to delete ALL participating teams? (Admin accounts preserved). This action is permanent.')) return;
    if (prompt('Type "DELETE ALL TEAMS" to confirm:') !== 'DELETE ALL TEAMS') {
      alert('Batch deletion cancelled. Confirmation phrase did not match.');
      return;
    }

    try {
      const res = await fetch('/api/admin/teams?mode=all', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Successfully deleted all ${data.count} participating teams.`);
        fetchTeams();
        fetchProblems();
      } else {
        alert(data.error || 'Failed to delete all teams.');
      }
    } catch (e) {
      alert('Error performing batch deletion of teams.');
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm('⚠️ WARNING: This will delete ALL non-admin teams, problem statements, submissions, and evaluation results. Are you sure you want a clean database reset?')) return;

    setResettingData(true);
    try {
      const res = await fetch('/api/admin/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchTeams();
        fetchProblems();
      } else {
        alert(data.error || 'Failed to reset database.');
      }
    } catch (e) {
      alert('Error resetting database.');
    } finally {
      setResettingData(false);
    }
  };

  const handleSeedDemoTeams = async () => {
    setSeedingDemo(true);
    try {
      const res = await fetch('/api/admin/seed-demo-teams', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(`Successfully generated ${data.created_count} realistic demo teams with locked problem statements!`);
        fetchTeams();
        fetchProblems();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleEvaluateSingle = async (teamId: string) => {
    setEvaluatingTeamId(teamId);
    try {
      const res = await fetch('/api/admin/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_id: teamId })
      });
      const data = await res.json();
      if (data.success) {
        await fetchTeams();
        if (inspectTeam && inspectTeam.id === teamId) {
          setInspectTeam(null);
        }
      } else {
        alert(data.error || 'Evaluation failed.');
      }
    } catch (e) {
      alert('Error connecting to evaluation agent pipeline.');
    } finally {
      setEvaluatingTeamId(null);
    }
  };

  const handleEvaluateAll = async () => {
    setEvaluatingAll(true);
    try {
      const res = await fetch('/api/admin/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluate_all: true })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Successfully evaluated ${data.evaluated_count} submitted teams!`);
        await fetchTeams();
      } else {
        alert(data.error || 'Batch evaluation failed.');
      }
    } catch (e) {
      alert('Error running batch evaluation pipeline.');
    } finally {
      setEvaluatingAll(false);
    }
  };

  const handleScoreOverride = async (teamId: string) => {
    if (!overrideScore) return;
    try {
      const res = await fetch('/api/admin/teams', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: teamId,
          new_score: parseFloat(overrideScore)
        })
      });
      const data = await res.json();
      if (data.success) {
        setOverrideMsg('Score override updated successfully!');
        fetchTeams();
        if (inspectTeam) {
          setInspectTeam({ ...inspectTeam, final_score: parseFloat(overrideScore) });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getDemoVerificationBadge = (team: any) => {
    const demoUrl = team.submission?.demo_link || team.demo_link || '';
    if (!demoUrl) {
      return {
        label: 'No Demo URL',
        className: 'bg-slate-900 text-slate-400 border-slate-800'
      };
    }

    const analysis = team?.analysis || {};
    const meta = analysis?.meta || {};
    const browserSignals = meta?.browser_signals || analysis?.browser_signals || [];

    const isBrowserVerified = Array.isArray(browserSignals) && browserSignals.some((s: any) => s?.browser_verified === true || s?.type === 'BROWSER_VERIFIED');
    const isHttpFallback = Array.isArray(browserSignals) && browserSignals.some((s: any) => s?.type === 'HTTP_FALLBACK' || s?.type === 'HTTP_ONLY_NO_IMAGE');
    const demoLoads = meta?.demo_loads ?? analysis?.demo_loads;

    if (isBrowserVerified) {
      return {
        label: 'Browser Verified ✓',
        className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
      };
    } else if (isHttpFallback || demoLoads === true) {
      return {
        label: 'HTTP Verified',
        className: 'bg-amber-500/10 text-amber-400 border-amber-500/30'
      };
    } else if (demoLoads === false) {
      return {
        label: 'Load Failed',
        className: 'bg-rose-500/10 text-rose-400 border-rose-500/30'
      };
    }

    return {
      label: 'Live Link',
      className: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
    };
  };

  // Participant teams filtering (excluding admin)
  const participantTeams = teams.filter(t => !t.is_admin && t.leader_email !== 'dhina7250@gmail.com');

  const filteredTeams = participantTeams.filter(t => {
    const matchesSearch = 
      (t.team_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.leader_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.problem_statement?.title || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    const badge = getDemoVerificationBadge(t);
    const demoUrl = t.submission?.demo_link || t.demo_link || '';

    if (demoFilter === 'live') {
      return !!demoUrl && badge.label !== 'Load Failed';
    } else if (demoFilter === 'failed') {
      return badge.label === 'Load Failed';
    } else if (demoFilter === 'verified') {
      return badge.label === 'Browser Verified ✓';
    }

    return true;
  });

  const filteredProblems = problems.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  // Summary Metrics
  const totalSubmissions = participantTeams.filter(t => t.submission_status === 'submitted' || t.submission_status === 'evaluated').length;
  const totalEvaluated = participantTeams.filter(t => t.submission_status === 'evaluated').length;
  const lockedProblemsCount = problems.filter(p => p.status === 'taken' || p.teams_count > 0).length;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center mx-auto text-purple-400">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">Administrator Access</h1>
            <p className="text-xs text-slate-400">Sign in with your hackathon credentials</p>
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
              {authLoading ? 'Authenticating...' : 'Sign In to Admin Dashboard'}
            </button>
          </form>

          <div className="text-center pt-2 text-xs text-slate-500">
            Team Leader? <a href="/login" className="text-purple-400 font-semibold hover:underline">Sign In Here</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-slate-900/90 p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-purple-400 bg-purple-950/60 border border-purple-800/50 px-3 py-1 rounded-full">
            <Cpu className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span>Hackathon Management Console</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Admin Executive Dashboard</h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-xl">
            Monitor team occupancy, manage problem statements, run multi-agent evaluation rounds, and control leaderboard releases.
          </p>
        </div>

        {/* PRIMARY ACTIONS BAR */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <button
            onClick={handleEvaluateAll}
            disabled={evaluatingAll}
            className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 shadow-lg shadow-purple-600/25 transition-all flex items-center space-x-2 shrink-0"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{evaluatingAll ? 'Running Batch Evaluation...' : 'Evaluate All Teams'}</span>
          </button>

          <button
            onClick={() => setShowAddTeamModal(true)}
            className="px-4 py-3 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md transition-all flex items-center space-x-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Team</span>
          </button>



          <a
            href="/admin/rounds"
            className="px-4 py-3 rounded-xl text-xs font-bold text-amber-300 bg-amber-950/40 border border-amber-800/50 hover:bg-amber-900/60 transition-all flex items-center space-x-1.5"
          >
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>3-Round Matrix</span>
          </a>

          {/* MORE TOOLS DROPDOWN */}
          <div className="relative">
            <button
              onClick={() => setShowToolsMenu(!showToolsMenu)}
              className="p-3 rounded-xl text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all flex items-center space-x-1"
              title="More Administrative Tools"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showToolsMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-2 z-50 space-y-1 text-xs font-semibold">
                <a
                  href="/api/admin/export?type=submissions"
                  download
                  className="flex items-center space-x-2 px-3 py-2 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Export Submissions CSV</span>
                </a>

                <a
                  href="/api/admin/export?type=results"
                  download
                  className="flex items-center space-x-2 px-3 py-2 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export Results CSV</span>
                </a>

                <button
                  onClick={async () => {
                    setShowToolsMenu(false);
                    if (!confirm('Load and reset problem statements dataset?')) return;
                    try {
                      const res = await fetch('/api/admin/seed-problems', { method: 'POST' });
                      const data = await res.json();
                      if (data.success) {
                        alert(`🎉 ${data.message}`);
                        fetchProblems();
                        fetchTeams();
                      }
                    } catch (e) { alert('Error seeding problems.'); }
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-emerald-300 hover:bg-emerald-950/50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sync Problem Statements</span>
                </button>

                <button
                  onClick={async () => {
                    setShowToolsMenu(false);
                    const email = prompt('Recipient email for Brevo test:', 'dhina7250@gmail.com');
                    if (!email) return;
                    try {
                      const res = await fetch('/api/admin/notifications/test', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ recipient: email })
                      });
                      const data = await res.json();
                      alert(data.message || 'Test email completed.');
                    } catch (e) { alert('Failed test email.'); }
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-cyan-300 hover:bg-cyan-950/50"
                >
                  <Bot className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Test Email SMTP</span>
                </button>

                <div className="pt-1 border-t border-slate-800 space-y-1">
                  <button
                    onClick={() => {
                      setShowToolsMenu(false);
                      handleDeleteAllProblems();
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Delete All Problems</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowToolsMenu(false);
                      handleDeleteAllTeams();
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Delete All Teams</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowToolsMenu(false);
                      handleResetDatabase();
                    }}
                    disabled={resettingData}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-950/50"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
                    <span>Reset All Data</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* KPI METRICS OVERVIEW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: TOTAL TEAMS */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Participating Teams</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white font-mono">{participantTeams.length}</span>
            <span className="text-xs text-slate-400">/ 80 Slots (20 Problems × 4)</span>
          </div>
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-purple-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, (participantTeams.length / 80) * 100)}%` }} 
            />
          </div>
        </div>

        {/* KPI 2: PROBLEM STATEMENTS */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Shortlist Challenges</span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white font-mono">{problems.length}</span>
            <span className="text-xs text-slate-400">{lockedProblemsCount} active locks</span>
          </div>
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-cyan-400 h-full rounded-full transition-all duration-500" 
              style={{ width: `${problems.length > 0 ? (lockedProblemsCount / problems.length) * 100 : 0}%` }} 
            />
          </div>
        </div>

        {/* KPI 3: SUBMISSIONS */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Submissions</span>
            <Send className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white font-mono">{totalSubmissions}</span>
            <span className="text-xs text-slate-400">projects submitted</span>
          </div>
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${participantTeams.length > 0 ? (totalSubmissions / participantTeams.length) * 100 : 0}%` }} 
            />
          </div>
        </div>

        {/* KPI 4: EVALUATED TEAMS */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Evaluated Teams</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white font-mono">{totalEvaluated}</span>
            <span className="text-xs text-slate-400">scored by AI matrix</span>
          </div>
          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-amber-400 h-full rounded-full transition-all duration-500" 
              style={{ width: `${totalSubmissions > 0 ? (totalEvaluated / totalSubmissions) * 100 : 0}%` }} 
            />
          </div>
        </div>

      </div>

      {/* NAVIGATION TABS & SEARCH & DEMO FILTERS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        
        {/* TABS */}
        <div className="flex items-center space-x-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('teams')}
            className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'teams'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Teams ({participantTeams.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('problems')}
            className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'problems'
                ? 'bg-cyan-600 text-slate-950 font-extrabold shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Problem Statements ({problems.length})</span>
          </button>
        </div>

        {/* DEMO VERIFICATION FILTERS & SEARCH */}
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {activeTab === 'teams' && (
            <div className="flex items-center space-x-1 p-1 bg-slate-900 rounded-xl border border-slate-800 text-[11px] font-semibold">
              <button
                onClick={() => setDemoFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  demoFilter === 'all' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setDemoFilter('live')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  demoFilter === 'live' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Live Demo
              </button>
              <button
                onClick={() => setDemoFilter('verified')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  demoFilter === 'verified' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Browser Verified
              </button>
              <button
                onClick={() => setDemoFilter('failed')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  demoFilter === 'failed' ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Failed
              </button>
            </div>
          )}

          {/* SEARCH BAR */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={activeTab === 'teams' ? "Search teams or leaders..." : "Search problem statements..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

      </div>

      {/* TAB CONTENT: TEAMS TABLE */}
      {activeTab === 'teams' && (
        <div>
          {loading ? (
            <div className="text-center py-20 text-slate-400 font-medium">Loading teams data...</div>
          ) : participantTeams.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/60 rounded-3xl border border-slate-800 p-8 space-y-4">
              <Users className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-lg font-bold text-white">No Participating Teams Registered</h3>
              <p className="text-slate-400 text-xs max-w-md mx-auto">
                Provision new teams by clicking <strong>"Add Team"</strong> or click <strong>"Seed Demo Teams"</strong> to populate test entries.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => setShowAddTeamModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  + Add First Team
                </button>
                <button
                  onClick={handleSeedDemoTeams}
                  disabled={seedingDemo}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700"
                >
                  {seedingDemo ? 'Generating...' : 'Seed 3 Demo Teams'}
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900/90 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
                      <th className="p-4">Rank</th>
                      <th className="p-4">Team Name & Leader</th>
                      <th className="p-4">Assigned Problem</th>
                      <th className="p-4">Demo Verification</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-center">Score</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-300">
                    {filteredTeams.map((t) => {
                      const demoBadge = getDemoVerificationBadge(t);
                      return (
                        <tr key={t.id} className="hover:bg-slate-900/40 transition-colors">
                          
                          <td className="p-4 font-mono font-bold text-white">
                            {t.rank > 0 ? `#${t.rank}` : '-'}
                          </td>

                          <td className="p-4">
                            <span className="font-bold text-white text-sm block">{t.team_name}</span>
                            <span className="text-slate-400 text-[11px]">Leader: {t.leader_name} ({t.leader_email})</span>
                          </td>

                          <td className="p-4 max-w-xs">
                            {t.problem_statement ? (
                              <div>
                                <span className="font-semibold text-slate-200 block truncate">{t.problem_statement.title}</span>
                                <span className="text-[10px] text-cyan-400 font-mono">{t.problem_statement.category}</span>
                              </div>
                            ) : (
                              <span className="text-slate-500 italic">No Problem Selected</span>
                            )}
                          </td>

                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] border font-semibold inline-block ${demoBadge.className}`}>
                              {demoBadge.label}
                            </span>
                          </td>

                          <td className="p-4">
                            {t.submission_status === 'evaluated' ? (
                              <span className="bg-purple-950/80 text-purple-300 border border-purple-800 px-2.5 py-1 rounded-full font-semibold uppercase text-[10px] inline-flex items-center space-x-1">
                                <CheckCircle2 className="w-3 h-3 text-purple-400" />
                                <span>Evaluated</span>
                              </span>
                            ) : t.submission_status === 'submitted' ? (
                              <span className="bg-indigo-950/80 text-indigo-300 border border-indigo-800 px-2.5 py-1 rounded-full font-semibold uppercase text-[10px]">
                                Submitted
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[10px] uppercase font-semibold">
                                Active
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-center font-mono font-extrabold text-sm">
                            {t.final_score !== null && t.final_score !== undefined ? (
                              <span className="text-amber-400 font-mono font-bold">{t.final_score}</span>
                            ) : (
                              <span className="text-slate-600">N/A</span>
                            )}
                          </td>

                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => handleEvaluateSingle(t.id)}
                              disabled={evaluatingTeamId === t.id}
                              className="px-3 py-1.5 bg-purple-950/60 hover:bg-purple-900 border border-purple-500/40 text-purple-300 font-semibold rounded-lg text-xs transition-all inline-flex items-center space-x-1"
                            >
                              <Play className="w-3 h-3 fill-purple-300" />
                              <span>{evaluatingTeamId === t.id ? 'Evaluating...' : 'Evaluate'}</span>
                            </button>

                            {t.analysis && (
                              <button
                                onClick={() => {
                                  setInspectTeam(t);
                                  setOverrideScore(t.final_score ? t.final_score.toString() : '');
                                  setOverrideRank(t.rank ? t.rank.toString() : '');
                                  setOverrideMsg('');
                                }}
                                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg text-xs transition-all inline-flex items-center space-x-1"
                              >
                                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                                <span>Scorecard</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleDeleteTeam(t.id, t.team_name)}
                              className="p-1.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/40 text-rose-300 rounded-lg text-xs transition"
                              title="Delete Team"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: PROBLEM STATEMENTS TABLE */}
      {activeTab === 'problems' && (
        <div className="space-y-6">
          {filteredProblems.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <FileText className="w-12 h-12 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm font-semibold">No problem statements match search query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProblems.map((p) => {
                const teamsCount = p.teams_count || 0;
                const maxCapacity = p.max_capacity || 4;
                const isFull = p.is_full || teamsCount >= maxCapacity;

                return (
                  <div key={p.id} className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4 flex flex-col justify-between hover:border-slate-700 transition-all">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider bg-cyan-950 border border-cyan-800 px-2.5 py-0.5 rounded-full">
                          {p.category}
                        </span>

                        <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          isFull 
                            ? 'bg-rose-950 text-rose-300 border-rose-800' 
                            : teamsCount > 0 
                            ? 'bg-amber-950 text-amber-300 border-amber-800' 
                            : 'bg-emerald-950 text-emerald-400 border-emerald-800'
                        }`}>
                          Slots: {teamsCount} / {maxCapacity} Teams
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white">{p.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{p.description}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-amber-300 font-mono text-[11px] font-bold">Prize: {p.prize}</span>
                      
                      <button
                        onClick={() => handleDeleteProblem(p.id, p.title)}
                        className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/40 text-rose-300 font-semibold rounded-lg text-xs transition inline-flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADD TEAM MODAL */}
      {showAddTeamModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 sm:p-8 rounded-3xl border border-emerald-500/40 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                Add New Team
              </h2>
              <button onClick={() => setShowAddTeamModal(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>

            {addTeamError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                {addTeamError}
              </div>
            )}

            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Team Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DataKnights AI"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Leader Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Alex Vance"
                  value={newLeaderName}
                  onChange={(e) => setNewLeaderName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Leader Email *</label>
                <input
                  type="email"
                  required
                  placeholder="alex@dataknights.ai"
                  value={newLeaderEmail}
                  onChange={(e) => setNewLeaderEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Assigned Password *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  placeholder="Password123"
                  value={newTeamPassword}
                  onChange={(e) => setNewTeamPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddTeamModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addTeamLoading}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300"
                >
                  {addTeamLoading ? 'Provisioning...' : 'Provision Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PROBLEM MODAL */}
      {showAddProblemModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg p-6 sm:p-8 rounded-3xl border border-cyan-500/40 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-cyan-400" />
                Add Problem Statement
              </h2>
              <button onClick={() => setShowAddProblemModal(false)} className="text-slate-400 hover:text-white font-bold">✕</button>
            </div>

            {addProblemError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                {addProblemError}
              </div>
            )}

            <form onSubmit={handleCreateProblem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Real-Time Credit Card Anomaly Detection"
                  value={newProblemTitle}
                  onChange={(e) => setNewProblemTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Category *</label>
                  <select
                    value={newProblemCategory}
                    onChange={(e) => setNewProblemCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Data Analytics">Data Analytics</option>
                    <option value="Predictive Modeling">Predictive Modeling</option>
                    <option value="Computer Vision">Computer Vision</option>
                    <option value="LLM & NLP Analytics">LLM & NLP Analytics</option>
                    <option value="Financial Fraud">Financial Fraud</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Prize Amount</label>
                  <input
                    type="text"
                    value={newProblemPrize}
                    onChange={(e) => setNewProblemPrize(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Description *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the analytics challenge, datasets, and objectives..."
                  value={newProblemDescription}
                  onChange={(e) => setNewProblemDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Dataset Link (Optional)</label>
                <input
                  type="url"
                  placeholder="https://kaggle.com/datasets/..."
                  value={newProblemDataset}
                  onChange={(e) => setNewProblemDataset(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddProblemModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addProblemLoading}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300"
                >
                  {addProblemLoading ? 'Publishing...' : 'Publish Problem'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCORECARD INSPECTION MODAL */}
      {inspectTeam && inspectTeam.analysis && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-panel w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl border border-purple-500/40 space-y-6">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider block">AI Senior Engineer Scorecard</span>
                <h2 className="text-2xl font-bold text-white">{inspectTeam.team_name}</h2>
              </div>
              <button
                onClick={() => setInspectTeam(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-900 border border-slate-800 font-bold text-xs"
              >
                ✕ Close
              </button>
            </div>

            {/* Score Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              {Object.entries(inspectTeam.analysis.agent_scores_json || {}).map(([name, score]) => (
                <div key={name} className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-medium block truncate">{name}</span>
                  <span className="text-xl font-extrabold text-white font-mono">{score as number}</span>
                </div>
              ))}
            </div>

            {/* PERSONA ENGINEER FEEDBACK */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider">Senior Engineer Written Feedback</h3>
              <div className="space-y-3">
                {Object.entries(inspectTeam.analysis.engineer_feedback_json || {}).map(([persona, data]: [string, any]) => (
                  <div key={persona} className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-300">{persona}</span>
                      <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded">{data.score} / 100</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{data.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* MANUAL SCORE OVERRIDE CONTROL */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold text-white uppercase flex items-center space-x-1">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>Admin Manual Score Override</span>
              </h4>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-[10px] text-slate-400 uppercase block mb-1">Final Score (0-100)</label>
                  <input
                    type="number"
                    value={overrideScore}
                    onChange={(e) => setOverrideScore(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    onClick={() => handleScoreOverride(inspectTeam.id)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl"
                  >
                    Save Override
                  </button>
                </div>
              </div>

              {overrideMsg && <p className="text-xs text-emerald-400 font-medium">{overrideMsg}</p>}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
