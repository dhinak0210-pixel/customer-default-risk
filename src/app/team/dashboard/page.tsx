'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Users, 
  Lock, 
  UploadCloud, 
  CheckCircle2, 
  ExternalLink, 
  FileText,
  AlertCircle,
  LogOut,
  ShieldCheck,
  Compass,
  PlusCircle,
  Trash2,
  Edit3,
  UserPlus,
  Award,
  Trophy,
  BarChart2,
  Check,
  Sparkles,
  Code2,
  Globe,
  Clock,
  ChevronRight,
  User,
  Zap,
  Play,
  Eye,
  Megaphone,
  Shield,
  Settings,
  Lightbulb
} from 'lucide-react';

const ROLE_SUGGESTIONS = [
  'Team Lead',
  'Data Engineer',
  'ML Engineer',
  'Data Analyst',
  'Backend Developer',
  'Frontend Developer',
  'Project Manager'
];

interface TeamMember {
  id: string;
  team_id: string;
  member_name: string;
  role_in_team: string;
}

export default function TeamDashboardPage() {
  const [team, setTeam] = useState<any>(null);
  const [problem, setProblem] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [globalPhase, setGlobalPhase] = useState<string>('Submission Open');
  const [settings, setSettings] = useState<any>(null);
  const [scheduleState, setScheduleState] = useState<any>(null);
  const [roundStatuses, setRoundStatuses] = useState<any[]>([]);
  const [round1, setRound1] = useState<any>(null);
  const [round2, setRound2] = useState<any>(null);
  const [round3, setRound3] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Admin Mode Detection State
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [evaluatingTeam, setEvaluatingTeam] = useState(false);

  // Admin Notice Broadcast State
  const [adminNotice, setAdminNotice] = useState<string>('📢 Hackathon updates & submissions are now open. Ensure your GitHub repository and live demo URL are added!');
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [newNoticeInput, setNewNoticeInput] = useState('');

  // Admin Override Modal State
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideScoreInput, setOverrideScoreInput] = useState('');
  const [overrideMsg, setOverrideMsg] = useState('');

  // Teammate Form State
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [memberNameInput, setMemberNameInput] = useState('');
  const [memberRoleInput, setMemberRoleInput] = useState(ROLE_SUGGESTIONS[1]);
  const [customRole, setCustomRole] = useState('');
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [memberError, setMemberError] = useState('');

  useEffect(() => {
    const adminStored = localStorage.getItem('hackathon_admin');
    const teamStored = localStorage.getItem('hackathon_team');

    let currentTeamId = null;
    let paramTeamId = null;

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      paramTeamId = urlParams.get('team_id');
    }

    if (adminStored) {
      try {
        const parsedAdmin = JSON.parse(adminStored);
        if (parsedAdmin.is_admin || parsedAdmin.email === 'dhina7250@gmail.com') {
          setIsAdminUser(true);
          // If admin is logged in and not inspecting a specific participant team, redirect to admin page
          if (!paramTeamId) {
            window.location.href = '/admin';
            return;
          }
        }
      } catch (e) {}
    }

    if (teamStored) {
      try {
        const parsedTeam = JSON.parse(teamStored);
        // If the admin identity ("Dhina") was stored under team, redirect to admin page
        if ((parsedTeam.is_admin || parsedTeam.leader_email === 'dhina7250@gmail.com' || parsedTeam.team_name === 'Dhina') && !paramTeamId) {
          window.location.href = '/admin';
          return;
        }
        currentTeamId = parsedTeam.id;
        setTeam(parsedTeam);
      } catch (e) {}
    }

    if (paramTeamId) {
      currentTeamId = paramTeamId;
    }

    if (!currentTeamId && !teamStored && !adminStored) {
      window.location.href = '/login';
      return;
    }

    if (currentTeamId) {
      fetchTeamData(currentTeamId);
      fetchMembers(currentTeamId);
    }

    fetchSettings();
  }, []);

  const fetchTeamData = async (teamId: string) => {
    try {
      const res = await fetch(`/api/team?team_id=${teamId}`);
      const data = await res.json();
      if (data.team) {
        // If fetched team is the admin user ("Dhina"), redirect to /admin unless explicitly inspecting
        if (data.team.is_admin || data.team.leader_email === 'dhina7250@gmail.com' || data.team.team_name === 'Dhina') {
          const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
          if (!urlParams?.get('team_id')) {
            window.location.href = '/admin';
            return;
          }
        }

        setTeam(data.team);
        setProblem(data.problem);
        if (typeof window !== 'undefined') {
          localStorage.setItem('hackathon_team', JSON.stringify(data.team));
        }
        if (data.submission) setSubmission(data.submission);
        if (data.analysis) setAnalysis(data.analysis);
        if (data.round_statuses) setRoundStatuses(data.round_statuses);
        if (data.round_1) setRound1(data.round_1);
        if (data.round_2) setRound2(data.round_2);
        if (data.round_3) setRound3(data.round_3);
        if (data.scheduleState) setScheduleState(data.scheduleState);
        if (data.settings) {
          setSettings(data.settings);
          if (data.settings.hackathon_phase) setGlobalPhase(data.settings.hackathon_phase);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async (teamId: string) => {
    try {
      const res = await fetch(`/api/team/members?team_id=${teamId}`);
      const data = await res.json();
      if (data.members) {
        setMembers(data.members);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data.settings) {
        if (data.settings.hackathon_phase) setGlobalPhase(data.settings.hackathon_phase);
        if (data.settings.announcement) setAdminNotice(data.settings.announcement);
      }
    } catch (e) {}
  };

  const handleAdminEvaluateSingle = async () => {
    if (!team) return;
    setEvaluatingTeam(true);
    try {
      const res = await fetch('/api/admin/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_id: team.id })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Evaluation completed for team "${team.team_name}"!`);
        fetchTeamData(team.id);
      } else {
        alert(data.error || 'Evaluation failed.');
      }
    } catch (e) {
      alert('Error running evaluation.');
    } finally {
      setEvaluatingTeam(false);
    }
  };

  const handleAdminScoreOverride = async () => {
    if (!team || !overrideScoreInput) return;
    try {
      const res = await fetch('/api/admin/teams', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          new_score: parseFloat(overrideScoreInput)
        })
      });
      const data = await res.json();
      if (data.success) {
        setOverrideMsg('Score updated successfully!');
        fetchTeamData(team.id);
        setTimeout(() => setShowOverrideModal(false), 1200);
      } else {
        alert(data.error || 'Failed to update score.');
      }
    } catch (e) {
      alert('Error overriding score.');
    }
  };

  const handleUpdateNotice = async () => {
    if (!newNoticeInput.trim()) return;
    setAdminNotice(newNoticeInput);
    setIsEditingNotice(false);
    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcement: newNoticeInput })
      });
    } catch (e) {}
  };

  const handleLogout = () => {
    localStorage.removeItem('hackathon_team');
    localStorage.removeItem('hackathon_admin');
    window.location.href = '/';
  };

  // Teammate modal actions
  const openAddMember = () => {
    setEditingMember(null);
    setMemberNameInput('');
    setMemberRoleInput(ROLE_SUGGESTIONS[1]);
    setCustomRole('');
    setMemberError('');
    setShowMemberModal(true);
  };

  const openEditMember = (m: TeamMember) => {
    setEditingMember(m);
    setMemberNameInput(m.member_name);
    if (ROLE_SUGGESTIONS.includes(m.role_in_team)) {
      setMemberRoleInput(m.role_in_team);
      setCustomRole('');
    } else {
      setMemberRoleInput('CUSTOM');
      setCustomRole(m.role_in_team);
    }
    setMemberError('');
    setShowMemberModal(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    setMemberError('');

    const finalRole = memberRoleInput === 'CUSTOM' ? customRole : memberRoleInput;

    if (!memberNameInput.trim() || !finalRole.trim()) {
      setMemberError('Member name and role are required.');
      return;
    }

    setMemberSubmitting(true);

    try {
      if (editingMember) {
        const res = await fetch('/api/team/members', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingMember.id,
            member_name: memberNameInput,
            role_in_team: finalRole
          })
        });
        const data = await res.json();
        if (!res.ok) {
          setMemberError(data.error || 'Failed to update team member');
        } else {
          setShowMemberModal(false);
          fetchMembers(team.id);
        }
      } else {
        const res = await fetch('/api/team/members', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            team_id: team.id,
            member_name: memberNameInput,
            role_in_team: finalRole
          })
        });
        const data = await res.json();
        if (!res.ok) {
          setMemberError(data.error || 'Failed to add team member');
        } else {
          setShowMemberModal(false);
          fetchMembers(team.id);
        }
      }
    } catch (err: any) {
      setMemberError('Network error trying to save team member.');
    } finally {
      setMemberSubmitting(false);
    }
  };

  const handleDeleteMember = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from team roster?`)) return;

    try {
      const res = await fetch(`/api/team/members?id=${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchMembers(team.id);
      } else {
        alert('Failed to delete team member.');
      }
    } catch (e) {
      alert('Error deleting team member.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 font-medium">
        Loading Team Dashboard...
      </div>
    );
  }

  if (!team) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="p-4 bg-rose-950/40 border border-rose-500/30 rounded-2xl text-rose-300 text-sm">
          Access Restricted: Sign in to view team dashboard.
        </div>
        <Link href="/login" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl inline-block">
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 font-sans">
      
      {/* 🛡️ ADMIN MANAGEMENT TOOLBAR */}
      {isAdminUser && (
        <div className="bg-gradient-to-r from-purple-950/90 via-indigo-950/90 to-slate-900 border border-purple-500/50 p-4 rounded-2xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-purple-900/60 border border-purple-500/40 text-purple-300">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Admin Inspection Mode</span>
              </div>
              <p className="text-slate-300 text-xs font-medium">
                Inspecting Team: <strong className="text-white">{team.team_name}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleAdminEvaluateSingle}
              disabled={evaluatingTeam}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition flex items-center space-x-1.5 shadow-md"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{evaluatingTeam ? 'Evaluating...' : 'Evaluate Team'}</span>
            </button>

            <button
              onClick={() => {
                setOverrideScoreInput(team.final_score ? team.final_score.toString() : '');
                setOverrideMsg('');
                setShowOverrideModal(true);
              }}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center space-x-1.5"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-400" />
              <span>Override Score</span>
            </button>

            <a
              href="/admin"
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold rounded-xl transition flex items-center space-x-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </a>
          </div>
        </div>
      )}

      {/* 📢 OFFICIAL ADMIN ANNOUNCEMENTS BANNER */}
      <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-indigo-500/30 bg-slate-900/90 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Megaphone className="w-4 h-4 text-indigo-400 animate-bounce" />
            <span className="text-xs font-extrabold uppercase tracking-wider">Official Announcement</span>
          </div>

          {isAdminUser && (
            <button
              onClick={() => {
                setNewNoticeInput(adminNotice);
                setIsEditingNotice(!isEditingNotice);
              }}
              className="text-[11px] text-cyan-400 hover:underline font-semibold"
            >
              {isEditingNotice ? 'Cancel' : 'Edit Notice'}
            </button>
          )}
        </div>

        {isEditingNotice ? (
          <div className="flex gap-2 pt-2">
            <input
              type="text"
              value={newNoticeInput}
              onChange={(e) => setNewNoticeInput(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              onClick={handleUpdateNotice}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl"
            >
              Broadcast
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-300 leading-relaxed font-medium">{adminNotice}</p>
        )}
      </div>

      {/* HEADER BANNER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-slate-900/90 p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{team.team_name}</h1>
          <p className="text-slate-400 text-xs sm:text-sm">
            Leader: <span className="text-white font-semibold">{team.leader_name}</span> ({team.leader_email})
          </p>
        </div>

        {/* HEADER QUICK ACTIONS */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          {!problem ? (
            <Link
              href="/team/problems"
              className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2"
            >
              <Compass className="w-4 h-4" />
              <span>Select Problem Statement</span>
            </Link>
          ) : team.submission_status === 'submitted' || team.submission_status === 'evaluated' ? (
            <span className="px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Project Submitted</span>
            </span>
          ) : (
            <Link
              href="/dashboard/submit"
              className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Submit Final Project</span>
            </Link>
          )}

          <button
            onClick={handleLogout}
            className="px-4 py-3 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-700 hover:border-rose-800/50 transition-all flex items-center space-x-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 3-ROUND STEPPER TRACKER */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">24-Hour 3-Round Hackathon Stepper</h2>
          </div>
          <span className="text-xs font-mono text-cyan-300 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full w-fit font-bold">
            Active Status: {settings?.results_published ? 'Results Published' : `Round ${settings?.current_round || 1}`}
          </span>
        </div>

        {/* STEPPER CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            { roundNum: 1, label: 'Round 1', name: 'Idea Presentation', weight: '20% Weight', open: settings?.round_1_open },
            { roundNum: 2, label: 'Round 2', name: 'Progress Review', weight: '30% Weight', open: settings?.round_2_open },
            { roundNum: 3, label: 'Round 3', name: 'Final Output & Demo', weight: '50% Weight', open: settings?.round_3_open },
            { roundNum: 4, label: 'Results', name: 'Final Score & Rank', weight: '100% Total', open: settings?.results_published }
          ].map((step) => {
            const currentRoundNum = settings?.results_published ? 4 : (settings?.current_round || 1);
            const isCompleted = step.roundNum < currentRoundNum;
            const isCurrent = step.roundNum === currentRoundNum;

            return (
              <div 
                key={step.label}
                className={`p-4 rounded-2xl border flex flex-col justify-between transition-all ${
                  isCurrent 
                    ? 'bg-indigo-950/60 border-indigo-500/80 ring-2 ring-indigo-500/30 shadow-lg shadow-indigo-500/10' 
                    : isCompleted 
                    ? 'bg-slate-900/90 border-emerald-500/40' 
                    : 'bg-slate-950/60 border-slate-800/60 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    isCurrent 
                      ? 'bg-indigo-600 text-white' 
                      : isCompleted 
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50' 
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {step.roundNum === 4 ? 'FINAL' : `ROUND 0${step.roundNum}`}
                  </span>

                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : isCurrent ? (
                    <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-700" />
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-xs font-bold ${isCurrent ? 'text-white' : isCompleted ? 'text-slate-200' : 'text-slate-400'}`}>
                      {step.name}
                    </h3>
                    <span className="text-[10px] text-cyan-400 font-mono font-bold">{step.weight}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 flex items-center space-x-1">
                    <span>
                      {step.roundNum < 4 && scheduleState?.rounds?.[step.roundNum]
                        ? scheduleState.rounds[step.roundNum].statusText
                        : step.open ? '🟢 Open Now' : isCompleted ? '✅ Completed' : '🔒 Pending'}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 3 ROUND CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* ROUND 1 CARD */}
          {(() => {
            const r1Status = roundStatuses.find(r => r.round === 1)?.status || (round1 ? 'submitted' : 'not_submitted');
            const r1Score = roundStatuses.find(r => r.round === 1)?.score;
            const isOpen = settings?.round_1_open;
            const r1Schedule = scheduleState?.rounds?.[1];

            return (
              <div className={`p-6 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                r1Status === 'scored' 
                  ? 'bg-purple-950/20 border-purple-500/40'
                  : r1Status === 'submitted'
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : isOpen
                  ? 'bg-slate-900 border-indigo-500/40'
                  : 'bg-slate-950/50 border-slate-800/60 opacity-80'
              }`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-indigo-400 bg-indigo-950/80 border border-indigo-800 px-2.5 py-0.5 rounded-full">
                      Round 1 (20% Weight)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  {r1Schedule && (
                    <div className="px-3 py-1.5 bg-indigo-950/40 border border-indigo-800/30 rounded-xl text-[11px] font-mono text-indigo-300 flex items-center justify-between">
                      <span>⏱️ Status:</span>
                      <span className="font-bold">{r1Schedule.statusText}</span>
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-bold text-white">Idea Presentation</h3>
                    <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                      Problem understanding, proposed approach, 24-hour plan, and optional pitch link.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Submission Status:</span>
                      <span className={`font-bold capitalize ${
                        r1Status === 'scored' ? 'text-purple-400' : r1Status === 'submitted' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {roundStatuses.find(r => r.round === 1)?.auto_zero ? 'Scored 0 (Auto-Zero)' : r1Status.replace('_', ' ')}
                      </span>
                    </div>

                    {r1Score !== null && r1Score !== undefined && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                        <span className="text-slate-300 font-semibold">Round 1 Score:</span>
                        <span className="text-base font-black text-purple-300 font-mono">{r1Score} / 100</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  {!problem ? (
                    <Link href="/team/problems" className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl inline-block text-center transition">
                      Lock Problem First
                    </Link>
                  ) : (
                    <Link
                      href="/team/round/1"
                      className={`w-full py-2.5 font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-1.5 transition ${
                        isOpen
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <span>{round1 ? 'View / Edit Round 1' : 'Complete Round 1'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ROUND 2 CARD */}
          {(() => {
            const r2Status = roundStatuses.find(r => r.round === 2)?.status || (round2 ? 'submitted' : 'not_submitted');
            const r2Score = roundStatuses.find(r => r.round === 2)?.score;
            const completionPercent = round2?.completion_percent ?? 0;
            const isR1Done = Boolean(round1?.title && round1?.problem_understanding);
            const isOpen = settings?.round_2_open && isR1Done;
            const r2Schedule = scheduleState?.rounds?.[2];

            return (
              <div className={`p-6 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                !isR1Done
                  ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                  : r2Status === 'scored' 
                  ? 'bg-purple-950/20 border-purple-500/40'
                  : r2Status === 'submitted'
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : isOpen
                  ? 'bg-slate-900 border-cyan-500/40'
                  : 'bg-slate-950/50 border-slate-800/60 opacity-80'
              }`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-cyan-400 bg-cyan-950/80 border border-cyan-800 px-2.5 py-0.5 rounded-full">
                      Round 2 (30% Weight)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      !isR1Done ? 'bg-rose-950 text-rose-300 border border-rose-800' : isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {!isR1Done ? '🔒 Locked (Complete R1)' : isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  {r2Schedule && (
                    <div className="px-3 py-1.5 bg-cyan-950/40 border border-cyan-800/30 rounded-xl text-[11px] font-mono text-cyan-300 flex items-center justify-between">
                      <span>⏱️ Status:</span>
                      <span className="font-bold">{r2Schedule.statusText}</span>
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-bold text-white">Midway Implementation Milestone</h3>
                    <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                      Report progress, slider completion rate, blockers, and partial output charts.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Completion %:</span>
                      <span className="text-sm font-black font-mono text-cyan-300">{completionPercent}%</span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full transition-all duration-500"
                        style={{ width: `${completionPercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-400">Status:</span>
                      <span className={`font-bold capitalize ${
                        r2Status === 'scored' ? 'text-purple-400' : r2Status === 'submitted' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {roundStatuses.find(r => r.round === 2)?.auto_zero ? 'Scored 0 (Auto-Zero)' : r2Status.replace('_', ' ')}
                      </span>
                    </div>

                    {r2Score !== null && r2Score !== undefined && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                        <span className="text-slate-300 font-semibold">Round 2 Score:</span>
                        <span className="text-base font-black text-purple-300 font-mono">{r2Score} / 100</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    href={isR1Done ? '/team/round/2' : '/team/round/1'}
                    className={`w-full py-2.5 font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-1.5 transition ${
                      !isR1Done
                        ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 border border-slate-700/50'
                        : isOpen
                        ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    <span>{!isR1Done ? 'Locked — Complete Round 1 First' : round2 ? 'View / Edit Round 2' : 'Complete Round 2'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* ROUND 3 CARD */}
          {(() => {
            const r3Status = roundStatuses.find(r => r.round === 3)?.status || (round3 ? 'submitted' : 'not_submitted');
            const r3Score = roundStatuses.find(r => r.round === 3)?.score;
            const isR1Done = Boolean(round1?.title && round1?.problem_understanding);
            const isOpen = settings?.round_3_open && isR1Done;
            const r3Schedule = scheduleState?.rounds?.[3];

            return (
              <div className={`p-6 rounded-3xl border transition-all flex flex-col justify-between space-y-4 ${
                !isR1Done
                  ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                  : r3Status === 'scored' 
                  ? 'bg-purple-950/20 border-purple-500/40'
                  : r3Status === 'submitted'
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : isOpen
                  ? 'bg-slate-900 border-indigo-500/40'
                  : 'bg-slate-950/50 border-slate-800/60 opacity-80'
              }`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-950/80 border border-amber-800 px-2.5 py-0.5 rounded-full">
                      Round 3 (50% Weight)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      !isR1Done ? 'bg-rose-950 text-rose-300 border border-rose-800' : isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {!isR1Done ? '🔒 Locked (Complete R1)' : isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  {r3Schedule && (
                    <div className="px-3 py-1.5 bg-amber-950/40 border border-amber-800/30 rounded-xl text-[11px] font-mono text-amber-300 flex items-center justify-between">
                      <span>⏱️ Status:</span>
                      <span className="font-bold">{r3Schedule.statusText}</span>
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-bold text-white">Final Output & Demo</h3>
                    <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                      GitHub repository, notebook deliverables, outputs, and optional live demo bonus.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Submission Status:</span>
                      <span className={`font-bold capitalize ${
                        r3Status === 'scored' ? 'text-purple-400' : r3Status === 'submitted' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {roundStatuses.find(r => r.round === 3)?.auto_zero ? 'Scored 0 (Auto-Zero)' : r3Status.replace('_', ' ')}
                      </span>
                    </div>

                    {r3Score !== null && r3Score !== undefined && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                        <span className="text-slate-300 font-semibold">Round 3 Score:</span>
                        <span className="text-base font-black text-purple-300 font-mono">{r3Score} / 100</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    href={isR1Done ? '/team/round/3' : '/team/round/1'}
                    className={`w-full py-2.5 font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-1.5 transition ${
                      !isR1Done
                        ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 border border-slate-700/50'
                        : isOpen
                        ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    <span>{!isR1Done ? 'Locked — Complete Round 1 First' : round3 ? 'View / Edit Round 3' : 'Complete Round 3'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })()}
        </div>

        {/* RESULTS PUBLISHED ANNOUNCEMENT BANNER */}
        {(globalPhase === 'Results Published' || settings?.results_published || team.submission_status === 'evaluated') && (
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-purple-500/20 border border-amber-500/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-amber-400" />
              <div>
                <h3 className="text-base font-bold text-white">Hackathon Results are Officially Published!</h3>
                <p className="text-xs text-slate-300">View your team's final rank placement, per-round scores (20/30/50), and AI persona feedback.</p>
              </div>
            </div>
            <Link
              href="/team/results"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition shadow-lg whitespace-nowrap"
            >
              View Official Results & Scorecard →
            </Link>
          </div>
        )}
      </div>

      {/* MAIN DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* 1. CHOSEN PROBLEM STATEMENT CARD */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4 flex flex-col justify-between shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <Lock className="w-5 h-5 text-indigo-400" />
                <span>Chosen Problem Statement</span>
              </h2>
              {problem ? (
                <span className="bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Locked</span>
                </span>
              ) : (
                <span className="bg-slate-900 text-slate-400 border border-slate-800 px-3 py-1 rounded-full text-xs font-semibold">
                  Not Selected
                </span>
              )}
            </div>

            {problem ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-300 bg-cyan-950/80 border border-cyan-800 px-2.5 py-1 rounded-full">
                    {problem.category}
                  </span>
                  <span className="text-xs font-bold text-amber-400 font-mono">Award Pool: {problem.prize}</span>
                </div>

                <h3 className="text-xl font-bold text-white">{problem.title}</h3>
                <p className="text-slate-300 text-xs leading-relaxed">{problem.description}</p>
                
                {problem.dataset_link && (
                  <div className="pt-2">
                    <a
                      href={problem.dataset_link}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-800 rounded-xl text-xs font-mono inline-flex items-center space-x-2 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Download Dataset Benchmark</span>
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 space-y-4 bg-slate-950/40 rounded-2xl border border-slate-800/60">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <div>
                  <p className="text-slate-200 text-sm font-semibold">No Problem Selected Yet</p>
                  <p className="text-slate-400 text-xs mt-1">Select one of the 20 shortlisted problem statements (up to 4 teams per problem).</p>
                </div>
                <Link
                  href="/team/problems"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                >
                  <Compass className="w-4 h-4" />
                  <span>Browse & Lock Problem</span>
                </Link>
              </div>
            )}
          </div>

          {problem && (
            <div className="pt-3 border-t border-slate-800">
              <Link
                href="/team/problems"
                className="text-xs font-bold text-purple-300 hover:text-purple-200 flex items-center space-x-1"
              >
                <span>View all 20 problem statements</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* 2. TEAM LEADER DETAILS & ROSTER CARD */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <Users className="w-5 h-5 text-purple-400" />
                <span>Team Roster ({members.length + 1} Members)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">Manage team members and roles</p>
            </div>

            <button
              onClick={openAddMember}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/50 shadow-md shadow-indigo-600/20 transition-all flex items-center space-x-1.5 shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Teammate</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* LEADER CARD */}
            <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 space-y-1.5 relative">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-950 border border-indigo-800 px-2 py-0.5 rounded-md">
                  Team Leader
                </span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <h3 className="font-extrabold text-white text-sm">{team.leader_name}</h3>
              <p className="text-[11px] text-slate-300 font-mono truncate">{team.leader_email}</p>
            </div>

            {/* TEAMMATES CARDS */}
            {members.map((m) => (
              <div 
                key={m.id}
                className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all space-y-1.5 relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-purple-300 bg-purple-950 border border-purple-800/60 px-2 py-0.5 rounded-md">
                    {m.role_in_team}
                  </span>
                  
                  <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEditMember(m)}
                      className="p-1 text-slate-400 hover:text-indigo-300 transition-colors"
                      title="Edit Teammate"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMember(m.id, m.member_name)}
                      className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                      title="Remove Teammate"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-white text-sm">{m.member_name}</h3>
                <p className="text-[11px] text-slate-400 font-mono">Role: {m.role_in_team}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ADMIN OVERRIDE MODAL */}
      {showOverrideModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-purple-500/40 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <span>Admin Score Override ({team.team_name})</span>
              </h3>
              <button onClick={() => setShowOverrideModal(false)} className="text-slate-400 hover:text-white font-bold">
                ✕
              </button>
            </div>

            {overrideMsg && (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                {overrideMsg}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">New Final Score (0-100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={overrideScoreInput}
                  onChange={(e) => setOverrideScoreInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAdminScoreOverride}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Save Score Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TEAM MEMBER MODAL */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-purple-500/40 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-purple-400" />
                <span>{editingMember ? 'Edit Teammate' : 'Add New Teammate'}</span>
              </h3>
              <button onClick={() => setShowMemberModal(false)} className="text-slate-400 hover:text-white font-bold">
                ✕
              </button>
            </div>

            {memberError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                {memberError}
              </div>
            )}

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Teammate Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={memberNameInput}
                  onChange={(e) => setMemberNameInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 uppercase">Role in Team *</label>
                <select
                  value={memberRoleInput}
                  onChange={(e) => setMemberRoleInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  {ROLE_SUGGESTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                  <option value="CUSTOM">+ Custom Role...</option>
                </select>

                {memberRoleInput === 'CUSTOM' && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom role title..."
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    className="w-full mt-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={memberSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  {memberSubmitting ? 'Saving...' : 'Save Teammate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
