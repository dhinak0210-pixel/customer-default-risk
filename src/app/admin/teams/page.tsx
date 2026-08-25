'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Bot, 
  Cpu, 
  Search, 
  Filter, 
  Award, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ExternalLink, 
  GitBranch, 
  Eye, 
  Play, 
  Edit3, 
  Sparkles,
  ShieldAlert,
  BarChart3,
  UserCheck,
  RefreshCw,
  X,
  Building2,
  FileCode,
  Layers,
  Activity,
  ListOrdered,
  Download,
  UploadCloud,
  FileSpreadsheet,
  FileText,
  Trash2,
  Plus
} from 'lucide-react';

interface TeamItem {
  id: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  leader_phone?: string;
  submission_status: string;
  final_score: number | null;
  rank: number | null;
  problem_statement?: { id: string; title: string; category: string } | null;
  submission?: {
    title: string;
    description: string;
    demo_link: string;
    github_url: string;
    photos: string[];
    submitted_at: string;
  } | null;
  analysis?: {
    id: string;
    run_id?: string;
    run_status?: string;
    run_log?: { agent: string; status: string; durationMs: number; score?: number; failureReason?: string }[];
    agent_scores_json: Record<string, number>;
    engineer_feedback_json: Record<string, { feedback: string; score: number; recommendations?: string[] }>;
    demo_checklist_json: { feature: string; status: 'PASS' | 'PARTIAL' | 'FAIL'; note: string }[];
    demo_screenshots_json: string[];
    demo_load_time: number;
    anomaly_flags_json: string[];
    final_score: number;
    rank: number;
    analyzed_at: string;
  } | null;
}

export default function AdminTeamsConsolePage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('dhina7250@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'evaluated' | 'none'>('all');
  const [deckFilter, setDeckFilter] = useState<'all' | 'with_deck' | 'without_deck'>('all');
  
  // Evaluation loading state per team
  const [evaluatingMap, setEvaluatingMap] = useState<Record<string, boolean>>({});

  // Live Progress Polling Modal
  const [activeProgressTeam, setActiveProgressTeam] = useState<TeamItem | null>(null);
  const [progressData, setProgressData] = useState<any>(null);

  // Scorecard Modal
  const [selectedTeam, setSelectedTeam] = useState<TeamItem | null>(null);
  const [modalTab, setModalTab] = useState<'scorecard' | 'run_log'>('scorecard');

  // Override Modal
  const [overrideTeam, setOverrideTeam] = useState<TeamItem | null>(null);
  const [newScoreInput, setNewScoreInput] = useState<number>(85);
  const [adminNotesInput, setAdminNotesInput] = useState<string>('');
  const [savingOverride, setSavingOverride] = useState(false);
  const [batching, setBatching] = useState(false);
  const [seedingProblems, setSeedingProblems] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // File Upload Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);

  const CATEGORIES = [
    'all',
    'Retail, E-Commerce & CPG',
    'Supply Chain & Logistics',
    'Finance, Banking & InsurTech',
    'Healthcare & Biotech',
    'Telecom',
    'Marketing, Social & AdTech',
    'Transportation, Mobility & Smart City',
    'Manufacturing & Industrial IoT',
    'SaaS, Software & IT Operations',
    'Food, Restaurants & QSR',
    'Energy, Utilities & Climate',
    'HR, People & Workplaces',
    'Cybersecurity & Fraud',
    'Entertainment, Media & Gaming'
  ];

  const handleSeed70Problems = async () => {
    if (!confirm('Load and reset all 70 exclusive problem statements?')) return;
    setSeedingProblems(true);
    try {
      const res = await fetch('/api/admin/seed-problems', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(`🎉 ${data.message}`);
        await fetchTeams();
      } else {
        alert(data.error || 'Failed to seed problems.');
      }
    } catch (e) {
      alert('Error seeding problems.');
    } finally {
      setSeedingProblems(false);
    }
  };

  const handleResetTeamPassword = async (teamId: string, teamName: string) => {
    if (!confirm(`Reset password for team "${teamName}"?`)) return;
    try {
      const res = await fetch('/api/admin/teams/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_id: teamId })
      });
      const data = await res.json();
      if (data.success) {
        alert(`🔑 ${data.message}\nTemporary Password: ${data.temp_password}`);
      } else {
        alert(data.error || 'Failed to reset password.');
      }
    } catch (e) {
      alert('Error resetting password.');
    }
  };

  const handleToggleVoidTeam = async (team: TeamItem) => {
    const isVoiding = !team.voided;
    const actionStr = isVoiding ? 'void' : 'unvoid';
    let reason = '';
    if (isVoiding) {
      reason = prompt(`Reason for voiding team "${team.team_name}":`, 'Rule violation / Disqualified') || 'Disqualified';
      if (!reason) return;
    } else {
      if (!confirm(`Un-void team "${team.team_name}" and restore to competition?`)) return;
    }

    try {
      const res = await fetch('/api/admin/teams', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_id: team.id, action: actionStr, void_reason: reason })
      });
      const data = await res.json();
      if (data.success) {
        alert(`✅ ${data.message}`);
        fetchTeams();
      } else {
        alert(data.error || 'Failed to update team void status.');
      }
    } catch (e) {
      alert('Error updating void status.');
    }
  };

  const handleRoundOverrideAction = async (teamId: string, round: number, action: 'reopen' | 'force_score') => {
    let forceScore: number | undefined;
    if (action === 'force_score') {
      const val = prompt(`Enter manual numeric score (0-100) for Round ${round}:`, '85');
      if (val === null) return;
      forceScore = Number(val);
    } else {
      if (!confirm(`Reopen Round ${round} for this team? Status will reset to "not_submitted".`)) return;
    }

    try {
      const res = await fetch('/api/admin/rounds/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_id: teamId, round, action, force_score: forceScore })
      });
      const data = await res.json();
      if (data.success) {
        alert(`✅ ${data.message}`);
        fetchTeams();
      } else {
        alert(data.error || 'Failed to override round.');
      }
    } catch (e) {
      alert('Error executing round override.');
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Please select a file to upload (CSV, TSV, TXT, PDF, DOC, DOCX, or JSON).');
      return;
    }

    setUploadingFile(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await fetch('/api/admin/teams/import', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (data.success) {
        setImportResult(data);
        await fetchTeams();
      } else {
        alert(data.error || 'Failed to parse and import teams file.');
      }
    } catch (err: any) {
      alert('Error uploading file: ' + err.message);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteAllTeams = async () => {
    if (!confirm('⚠️ CRITICAL WARNING: Are you sure you want to delete ALL participating teams? (Admin accounts will be preserved). This action is permanent and cannot be undone.')) return;
    if (prompt('Type "DELETE ALL TEAMS" to confirm batch deletion:') !== 'DELETE ALL TEAMS') {
      alert('Batch deletion cancelled. Confirmation phrase did not match.');
      return;
    }

    try {
      const res = await fetch('/api/admin/teams?mode=all', {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Successfully deleted all ${data.count} participating teams.`);
        fetchTeams();
      } else {
        alert(data.error || 'Failed to delete all teams.');
      }
    } catch (err: any) {
      alert('Error performing batch deletion of teams.');
    }
  };


  const fetchTeams = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/teams');
      const data = await res.json();
      if (data.success && Array.isArray(data.teams)) {
        setTeams(data.teams);
      }
    } catch (e) {
      console.error('Failed to fetch teams:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const adminStored = localStorage.getItem('hackathon_admin');
    if (adminStored) {
      try {
        const parsed = JSON.parse(adminStored);
        if (parsed.is_admin === true || parsed.email === 'dhina7250@gmail.com') {
          setIsAdmin(true);
          fetchTeams();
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
          fetchTeams();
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
      }
    } catch (err: any) {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Polling helper for live evaluation progress
  useEffect(() => {
    if (!activeProgressTeam) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/judge/progress/${activeProgressTeam.id}`);
        const data = await res.json();
        if (data.success) {
          setProgressData(data);
          if (data.run_status === 'completed' || data.run_status === 'partial' || data.run_status === 'failed') {
            clearInterval(interval);
            setEvaluatingMap(prev => ({ ...prev, [activeProgressTeam.id]: false }));
            await fetchTeams();
          }
        }
      } catch (e) {
        console.error('Error polling progress:', e);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [activeProgressTeam]);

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
                Evaluating teams, running batch evaluations, loading datasets, and exporting submissions are restricted to system administrators.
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

  const handleEvaluateTeam = async (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    setEvaluatingMap(prev => ({ ...prev, [teamId]: true }));
    setActiveProgressTeam(team);
    setProgressData({
      percent_complete: 5,
      current_phase: 'Initializing Multi-Agent Pipeline...',
      run_status: 'running',
      completed_agents_count: 0,
      total_agents_count: 9,
      run_log: []
    });

    try {
      const res = await fetch('/api/judge/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId })
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.error || 'Failed to initialize evaluation.');
        setActiveProgressTeam(null);
        setEvaluatingMap(prev => ({ ...prev, [teamId]: false }));
      }
    } catch (e) {
      alert('Error triggering multi-agent evaluation pipeline.');
      setActiveProgressTeam(null);
      setEvaluatingMap(prev => ({ ...prev, [teamId]: false }));
    }
  };

  const handleBatchEvaluate = async () => {
    if (!confirm('Run batch multi-agent evaluation across all submitted teams?')) return;
    setBatching(true);
    try {
      const res = await fetch('/api/judge/batch', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(`🎉 ${data.message} Evaluating ${data.queued_count} teams in background queue.`);
        await fetchTeams();
      } else {
        alert(data.error || 'Batch evaluation failed.');
      }
    } catch (e) {
      alert('Error triggering batch evaluation.');
    } finally {
      setBatching(false);
    }
  };

  const handleSaveOverride = async () => {
    if (!overrideTeam) return;
    setSavingOverride(true);
    try {
      const res = await fetch('/api/admin/teams', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: overrideTeam.id,
          new_score: Number(newScoreInput),
          admin_notes: adminNotesInput.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setOverrideTeam(null);
        await fetchTeams();
      } else {
        alert(data.error || 'Failed to save score override.');
      }
    } catch (e) {
      alert('Error saving manual score override.');
    } finally {
      setSavingOverride(false);
    }
  };

  const getDemoVerificationBadge = (team: any) => {
    const demoUrl = team.submission?.demo_link || team.demo_link || '';
    if (!demoUrl) {
      return {
        label: 'Not verified / no URL',
        className: 'bg-slate-800 text-slate-400 border-slate-700'
      };
    }

    const analysis = team?.analysis || {};
    const meta = (analysis as any)?.meta || {};
    const browserSignals = meta?.browser_signals || (analysis as any)?.browser_signals || [];

    const isBrowserVerified = Array.isArray(browserSignals) && browserSignals.some((s: any) => s?.browser_verified === true || s?.type === 'BROWSER_VERIFIED');
    const isHttpFallback = Array.isArray(browserSignals) && browserSignals.some((s: any) => s?.type === 'HTTP_FALLBACK' || s?.type === 'HTTP_ONLY_NO_IMAGE');
    const demoLoads = meta?.demo_loads ?? (analysis as any)?.demo_loads;

    if (isBrowserVerified) {
      return {
        label: 'Browser verified ✓',
        className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
      };
    } else if (isHttpFallback || demoLoads === true) {
      return {
        label: 'HTTP only',
        className: 'bg-amber-500/10 text-amber-400 border-amber-500/30'
      };
    } else if (demoLoads === false) {
      return {
        label: 'Failed to load',
        className: 'bg-red-500/10 text-red-400 border-red-500/30'
      };
    }

    return {
      label: 'Not verified / no URL',
      className: 'bg-slate-800 text-slate-400 border-slate-700'
    };
  };

  // Filtered teams list
  const filteredTeams = teams.filter(t => {
    const matchesSearch = 
      t.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.leader_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.problem_statement?.title || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (categoryFilter !== 'all') {
      const cat = t.problem_statement?.category || (t.analysis as any)?.problem_category || '';
      if (cat.toLowerCase() !== categoryFilter.toLowerCase()) return false;
    }

    if (deckFilter === 'with_deck') {
      const hasDeck = Boolean(t.round_1_idea?.deck_url || (t.analysis as any)?.idea_deck_json?.deck_url);
      if (!hasDeck) return false;
    }
    if (deckFilter === 'without_deck') {
      const hasDeck = Boolean(t.round_1_idea?.deck_url || (t.analysis as any)?.idea_deck_json?.deck_url);
      if (hasDeck) return false;
    }

    const badge = getDemoVerificationBadge(t);
    const demoUrl = t.submission?.demo_link || '';

    if (statusFilter === 'submitted') return t.submission_status === 'submitted';
    if (statusFilter === 'evaluated') return t.submission_status === 'evaluated';
    if (statusFilter === 'none') return t.submission_status === 'none';
    if (statusFilter === ('live' as any)) return !!demoUrl && badge.label !== 'Failed to load';
    if (statusFilter === ('verified' as any)) return badge.label === 'Browser verified ✓';
    if (statusFilter === ('failed' as any)) return badge.label === 'Failed to load';

    return true;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Header Banner */}
        <div className="mb-8 p-8 rounded-2xl bg-gradient-to-r from-cyan-900/40 via-blue-900/30 to-purple-900/40 border border-cyan-500/30 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-3">
                <Cpu className="w-3.5 h-3.5" />
                Multi-Agent Evaluation & DAG Orchestrator
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Team Evaluation & AI Judging Hub
              </h1>
              <p className="text-slate-300 mt-2 max-w-2xl text-sm sm:text-base">
                Coordinate 10 fault-tolerant AI agents (Google, Amazon, Netflix, Microsoft personas + Playwright + Gemini Embeddings + Neural Ranker) with live real-time execution telemetry.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  setShowImportModal(true);
                  setImportResult(null);
                  setSelectedFile(null);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm transition shadow-lg active:scale-95"
              >
                <UploadCloud className="w-4 h-4" />
                Upload Teams File
              </button>


              <button
                onClick={handleBatchEvaluate}
                disabled={batching}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm transition shadow-lg active:scale-95 disabled:opacity-50"
              >
                <Layers className="w-4 h-4" />
                {batching ? 'Batching...' : 'Run All / Batch Evaluate'}
              </button>

              <button
                onClick={fetchTeams}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition shadow-lg active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              <a
                href="/api/admin/export?type=submissions&format=csv"
                download
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 font-semibold text-sm transition shadow-lg active:scale-95"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                Export CSV
              </a>

              <a
                href="/api/admin/export?type=submissions&format=pdf"
                download
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm transition shadow-lg shadow-rose-600/20 active:scale-95"
              >
                <FileText className="w-4 h-4 text-white" />
                Export Submissions PDF
              </a>

              {isAdmin && (
                <button
                  onClick={handleDeleteAllTeams}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800/80 text-rose-300 font-bold text-sm transition shadow-lg active:scale-95"
                >
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  Delete All Teams
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mb-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800 backdrop-blur-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search team name, leader, or problem statement..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-cyan-400 text-xs font-semibold px-3 py-2.5 rounded-lg focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Categories (14 Domains)</option>
              {CATEGORIES.filter(c => c !== 'all').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={deckFilter}
              onChange={e => setDeckFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-indigo-400 text-xs font-semibold px-3 py-2.5 rounded-lg focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Decks</option>
              <option value="with_deck">With PPT/PDF Deck 📄</option>
              <option value="without_deck">No Presentation Deck</option>
            </select>

            <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-950 p-1.5 rounded-lg border border-slate-800">
            {[
              { id: 'all', label: 'All Teams' },
              { id: 'submitted', label: 'Submitted' },
              { id: 'evaluated', label: 'Evaluated' },
              { id: 'verified', label: 'Browser Verified ✓' },
              { id: 'live', label: 'Live Demo' },
              { id: 'failed', label: 'Failed to Load' },
              { id: 'none', label: 'Not Submitted' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition ${
                  statusFilter === tab.id
                    ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

        {/* Teams List Table / Grid */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-cyan-500 border-t-transparent mb-4" />
            <p className="text-slate-400 text-sm">Loading hackathon teams & telemetry data...</p>
          </div>
        ) : filteredTeams.length === 0 ? (
          <div className="py-16 text-center bg-slate-900/40 rounded-xl border border-slate-800/60 p-8">
            <UserCheck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-300">No teams found</h3>
            <p className="text-slate-500 text-sm mt-1">Try adjusting your search query or status filter tab.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTeams.map((team, idx) => {
              const isEvaluating = evaluatingMap[team.id];
              const hasSubmitted = !!team.submission;
              const isEvaluated = team.submission_status === 'evaluated' && team.analysis;
              const demoBadge = getDemoVerificationBadge(team);

              return (
                <div
                  key={team.id}
                  className="bg-slate-900/80 rounded-xl border border-slate-800/80 p-5 hover:border-cyan-500/40 transition backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono">
                        #{team.rank ? `Rank ${team.rank}` : `Team ${idx + 1}`}
                      </span>

                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        {team.team_name}
                      </h3>

                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${demoBadge.className}`}>
                        {demoBadge.label}
                      </span>

                      {isEvaluated ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Evaluated
                        </span>
                      ) : hasSubmitted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" /> Submitted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold">
                          Pending Submission
                        </span>
                      )}

                      {team.analysis?.anomaly_flags_json && team.analysis.anomaly_flags_json.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" /> {team.analysis.anomaly_flags_json.length} Anomaly
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span><strong>Leader:</strong> {team.leader_name} ({team.leader_email})</span>
                      {team.problem_statement && (
                        <span className="text-cyan-400 flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> {team.problem_statement.title}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      {team.submission?.demo_link && (
                        <a
                          href={team.submission.demo_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" /> Demo Link
                        </a>
                      )}
                      {team.submission?.github_url && (
                        <a
                          href={team.submission.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-300 hover:text-white hover:underline"
                        >
                          <GitBranch className="w-3 h-3" /> GitHub Repo
                        </a>
                      )}
                      {(team.round_1_idea?.deck_url || (team.analysis as any)?.idea_deck_json?.deck_url) && (
                        <a
                          href={team.round_1_idea?.deck_url || (team.analysis as any)?.idea_deck_json?.deck_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-700/60 text-indigo-300 hover:text-white font-mono text-[11px] transition"
                        >
                          <FileText className="w-3 h-3 text-indigo-400" />
                          <span>Deck ({team.round_1_idea?.deck_pages || (team.analysis as any)?.idea_deck_json?.deck_pages || 1}p)</span>
                          {(team.analysis as any)?.idea_deck_json?.deck_score !== undefined && (
                            <span className="ml-1 text-amber-400 font-bold">
                              • {(team.analysis as any).idea_deck_json.deck_score}/100
                            </span>
                          )}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-slate-950/60 px-5 py-3 rounded-xl border border-slate-800/80 min-w-[150px]">
                    <Award className="w-8 h-8 text-cyan-400" />
                    <div>
                      <div className="text-xs text-slate-400 font-medium">Final Score</div>
                      <div className="text-2xl font-extrabold text-white">
                        {team.final_score !== null ? `${team.final_score}/100` : '--'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/teams/${team.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-200 font-semibold text-xs transition shadow-md"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Inspect Artifacts</span>
                    </Link>

                    {hasSubmitted && (
                      <button
                        onClick={() => handleEvaluateTeam(team.id)}
                        disabled={isEvaluating}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs transition shadow-md disabled:opacity-50"
                      >
                        {isEvaluating ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Running Agents...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            {isEvaluated ? 'Re-Evaluate AI' : 'Evaluate Team'}
                          </>
                        )}
                      </button>
                    )}

                    {isEvaluated && (
                      <button
                        onClick={() => {
                          setSelectedTeam(team);
                          setModalTab('scorecard');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Scorecard
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setOverrideTeam(team);
                        setNewScoreInput(team.final_score || 85);
                        setAdminNotesInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-xs transition"
                      title="Override Score"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleResetTeamPassword(team.id, team.team_name)}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-amber-300 border border-slate-800 text-xs transition"
                      title="Reset Team Password"
                    >
                      Key
                    </button>

                    <button
                      onClick={() => handleToggleVoidTeam(team)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border transition ${
                        team.voided
                          ? 'bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border-emerald-800'
                          : 'bg-rose-950/60 hover:bg-rose-900 text-rose-300 border-rose-800'
                      }`}
                      title={team.voided ? 'Un-void Team' : 'Void / Exclude Team'}
                    >
                      {team.voided ? 'Un-void' : 'Void'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>

      {/* LIVE PROGRESS MODAL */}
      {activeProgressTeam && progressData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                <Activity className="w-4 h-4 animate-pulse" />
                Live Agent Orchestration Pipeline
              </div>
              <button
                onClick={() => setActiveProgressTeam(null)}
                className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="text-xl font-bold text-white">{activeProgressTeam.team_name}</h3>
              <p className="text-xs text-slate-400 mt-1">Current Phase: <strong className="text-cyan-300">{progressData.current_phase}</strong></p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-300">Execution Progress</span>
                <span className="text-cyan-400">{progressData.percent_complete}%</span>
              </div>
              <div className="h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${progressData.percent_complete}%` }}
                />
              </div>
            </div>

            {/* Agent Live Log */}
            <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-800 max-h-48 overflow-y-auto">
              <div className="text-xs font-bold text-slate-400 flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                <span>Agent Name</span>
                <span>Status / Duration</span>
              </div>

              {progressData.run_log && progressData.run_log.length > 0 ? (
                progressData.run_log.map((log: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-900/60 last:border-0">
                    <span className="text-slate-200 font-medium">{log.agent}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">{log.durationMs ? `${log.durationMs}ms` : ''}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        log.status === 'FAILED' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                        'bg-blue-500/20 text-blue-400 border border-blue-500/30 animate-pulse'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-4">Initializing agents in dependency graph...</p>
              )}
            </div>

            {progressData.run_status === 'completed' || progressData.run_status === 'partial' ? (
              <button
                onClick={() => {
                  setSelectedTeam(activeProgressTeam);
                  setActiveProgressTeam(null);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs rounded-xl shadow-lg transition"
              >
                Evaluation Finished — Open Scorecard ({progressData.final_score}/100)
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* SCORECARD & RUN LOG MODAL */}
      {selectedTeam && selectedTeam.analysis && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedTeam(null)}
              className="absolute right-5 top-5 p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase">
                  Detailed AI Scorecard & Telemetry
                </span>
                {(selectedTeam.problem_statement?.category || (selectedTeam.analysis as any)?.problem_category) && (
                  <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold">
                    🏷️ {selectedTeam.problem_statement?.category || (selectedTeam.analysis as any)?.problem_category}
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-extrabold text-white flex items-center gap-3">
                {selectedTeam.team_name}
                <span className="text-emerald-400 text-xl font-mono">
                  ({selectedTeam.analysis.final_score}/100)
                </span>
              </h2>

              <div className="mt-2 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs space-y-1.5">
                <div className="text-cyan-300 font-semibold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  <strong>Assigned Problem:</strong> {selectedTeam.problem_statement?.title || (selectedTeam.analysis as any)?.problem_title || 'Data Analytics Challenge'}
                </div>
                {((selectedTeam.analysis as any)?.problem_metrics || (selectedTeam.analysis as any)?.agent_scores_json?.problem_metrics || []).length > 0 && (
                  <div className="text-slate-400 flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="font-semibold text-slate-300">Expected Metrics:</span>
                    {((selectedTeam.analysis as any)?.problem_metrics || (selectedTeam.analysis as any)?.agent_scores_json?.problem_metrics || []).map((m: string, idx: number) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-mono text-[11px] border border-slate-700">
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <button
                onClick={() => setModalTab('scorecard')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                  modalTab === 'scorecard' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                7-Factor Scorecard
              </button>
              <button
                onClick={() => setModalTab('run_log')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  modalTab === 'run_log' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                View Run Log & Telemetry
              </button>
            </div>

            {modalTab === 'scorecard' ? (
              <>
                {/* 7-Factor Radar Breakdown */}
                <div className="space-y-3 bg-slate-950 p-5 rounded-xl border border-slate-800">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-cyan-400" />
                    7-Factor Score Breakdown
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(selectedTeam.analysis.agent_scores_json).map(([key, val]) => (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-300">{key}</span>
                          <span className="text-cyan-400 font-bold">{val}/100</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 Senior MNC Reviews */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Bot className="w-4 h-4 text-purple-400" />
                    Senior MNC Engineer Reviews
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(selectedTeam.analysis.engineer_feedback_json || {}).map(([persona, data]) => (
                      <div key={persona} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                          <span className="font-bold text-cyan-400">{persona}</span>
                          <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                            {data.score}/100
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{data.feedback}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* RUN LOG TAB */
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Run ID: <code className="text-cyan-400">{selectedTeam.analysis.run_id || 'N/A'}</code></span>
                  <span>Status: <strong className="text-emerald-400">{selectedTeam.analysis.run_status || 'completed'}</strong></span>
                </div>

                <div className="space-y-2 bg-slate-950 p-5 rounded-xl border border-slate-800">
                  <div className="text-xs font-bold text-slate-400 flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                    <span>Agent Name</span>
                    <span>Status / Duration / Failure Reason</span>
                  </div>

                  {selectedTeam.analysis.run_log && selectedTeam.analysis.run_log.length > 0 ? (
                    selectedTeam.analysis.run_log.map((log, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-slate-900 border border-slate-800/80 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{log.agent}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-500">{log.durationMs}ms</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              log.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                              'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}>
                              {log.status}
                            </span>
                          </div>
                        </div>
                        {log.failureReason && (
                          <div className="text-[11px] text-red-400 pt-1">Failure Note: {log.failureReason}</div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 text-center py-4">No run log stored for this evaluation.</p>
                  )}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedTeam(null)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl transition"
              >
                Close Window
              </button>
            </div>

          </div>
        </div>
      )}

      {/* OVERRIDE SCORE MODAL */}
      {overrideTeam && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setOverrideTeam(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-cyan-400" />
                Override Score for {overrideTeam.team_name}
              </h3>
              <p className="text-slate-400 text-xs mt-1">
                Manually adjust final score (0-100) and attach admin evaluation notes.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  New Final Score (0 - 100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newScoreInput}
                  onChange={e => setNewScoreInput(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Manual Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Reason for score adjustment..."
                  value={adminNotesInput}
                  onChange={e => setAdminNotesInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setOverrideTeam(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveOverride}
                disabled={savingOverride}
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs rounded-lg transition shadow-md disabled:opacity-50"
              >
                {savingOverride ? 'Saving...' : 'Save Override'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD TEAMS FILE MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowImportModal(false)}
              className="absolute right-5 top-5 p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-2">
                <UploadCloud className="w-3.5 h-3.5" /> Bulk Team Importer
              </div>
              <h2 className="text-2xl font-extrabold text-white">Upload Teams Roster File</h2>
              <p className="text-slate-400 text-xs mt-1">
                Upload any file format (<strong>CSV, TSV, TXT, PDF, DOC, DOCX, JSON</strong>). The system automatically parses team names, leader emails, and provisions credentials.
              </p>
            </div>

            <form onSubmit={handleFileUpload} className="space-y-4">
              <div className="border-2 border-dashed border-cyan-500/30 hover:border-cyan-400 rounded-xl p-6 text-center bg-slate-950/60 transition cursor-pointer relative">
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.pdf,.doc,.docx,.json,.xlsx"
                  onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileSpreadsheet className="w-10 h-10 text-cyan-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-white">
                  {selectedFile ? selectedFile.name : 'Click or Drag & Drop File Here'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports CSV, TSV, TXT, PDF, DOC, DOCX, JSON
                </p>
              </div>

              {importResult && (
                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 text-xs space-y-2 max-h-48 overflow-y-auto">
                  <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> {importResult.message}
                  </div>
                  {importResult.imported_teams?.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-slate-300 font-semibold">Imported Teams & Passwords:</div>
                      {importResult.imported_teams.map((t: any) => (
                        <div key={t.id} className="text-slate-400 font-mono text-[11px] bg-slate-900 p-1.5 rounded flex justify-between">
                          <span>{t.team_name} ({t.leader_email})</span>
                          <span className="text-cyan-400">Pass: {t.temp_password}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {importResult.skipped_teams?.length > 0 && (
                    <div className="text-amber-400 text-[11px]">
                      Skipped ({importResult.skipped_count}): {importResult.skipped_teams.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg transition"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={uploadingFile || !selectedFile}
                  className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-lg transition shadow-md disabled:opacity-50 flex items-center gap-2"
                >
                  {uploadingFile ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Parsing & Provisioning...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" />
                      Upload & Import Teams
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
