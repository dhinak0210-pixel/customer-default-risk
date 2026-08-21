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
  Plus, 
  Trash2, 
  Award, 
  FileText,
  AlertCircle,
  Sparkles,
  MessageSquare,
  Bot,
  Send
} from 'lucide-react';

interface Member {
  member_name: string;
  role_in_team: string;
}

export default function DashboardPage() {
  const [team, setTeam] = useState<any>(null);
  const [problem, setProblem] = useState<any>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [submission, setSubmission] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // New member form inputs
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Data Engineer');
  const [updatingMembers, setUpdatingMembers] = useState(false);

  // Ask Persona Q&A State
  const [selectedPersona, setSelectedPersona] = useState('Data Quality Reviewer (Google Sr. Data Eng)');
  const [questionText, setQuestionText] = useState('');
  const [askingPersona, setAskingPersona] = useState(false);
  const [personaChat, setPersonaChat] = useState<{ persona: string; question: string; answer: string }[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_team');
    if (!stored) {
      window.location.href = '/login';
      return;
    }
    const currentTeam = JSON.parse(stored);
    setTeam(currentTeam);
    loadTeamData(currentTeam.id);
  }, []);

  const loadTeamData = async (teamId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/team?team_id=${teamId}`);
      const data = await res.json();
      if (data.team) {
        setTeam(data.team);
        setProblem(data.problem);
        setMembers(data.members || []);
        setSubmission(data.submission);
        setAnalysis(data.analysis);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;

    const updated = [...members, { member_name: newMemberName.trim(), role_in_team: newMemberRole }];
    await saveMembers(updated);
    setNewMemberName('');
  };

  const handleRemoveMember = async (index: number) => {
    const updated = members.filter((_, i) => i !== index);
    await saveMembers(updated);
  };

  const saveMembers = async (updatedMembers: Member[]) => {
    setUpdatingMembers(true);
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          members: updatedMembers
        })
      });
      const data = await res.json();
      if (data.success) {
        setMembers(updatedMembers);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingMembers(false);
    }
  };

  const handleAskPersona = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    setAskingPersona(true);
    try {
      const res = await fetch('/api/team/ask-persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          persona: selectedPersona,
          question: questionText
        })
      });

      const data = await res.json();
      if (data.success) {
        setPersonaChat([
          ...personaChat,
          { persona: selectedPersona, question: questionText, answer: data.answer }
        ]);
        setQuestionText('');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAskingPersona(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 font-medium">
        Loading Team Leader Dashboard...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* TEAM DASHBOARD BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/80 p-8 rounded-3xl border border-slate-800 backdrop-blur-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-indigo-400 bg-indigo-950/60 border border-indigo-800/40 px-3 py-1 rounded-full">
            <LayoutDashboard className="w-4 h-4" />
            <span>Team Leader Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">{team.team_name}</h1>
          <p className="text-slate-400 text-sm">
            Leader: <span className="text-slate-200 font-semibold">{team.leader_name}</span> ({team.leader_email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/submit"
            className="px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{submission ? 'Edit Submission' : 'Submit Project'}</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: PROBLEM STATEMENT & SUBMISSION STATUS */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* PROBLEM STATEMENT CARD */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <Lock className="w-5 h-5 text-indigo-400" />
                <span>Locked Problem Statement</span>
              </h2>
              {problem ? (
                <span className="badge-locked px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center space-x-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked exclusively for {team.team_name}</span>
                </span>
              ) : (
                <span className="badge-open px-3 py-1 rounded-full text-xs font-semibold">
                  No Problem Locked Yet
                </span>
              )}
            </div>

            {problem ? (
              <div className="space-y-4 pt-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-1 rounded-md">
                    {problem.category}
                  </span>
                  <span className="text-xs font-bold text-amber-400">Award: {problem.prize}</span>
                </div>
                
                <h3 className="text-xl font-bold text-white">{problem.title}</h3>
                <p className="text-slate-300 text-sm leading-relaxed">{problem.description}</p>

                <div className="pt-2">
                  <a
                    href={problem.dataset_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-slate-800 rounded-xl text-xs font-mono inline-flex items-center space-x-2 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Download Benchmark Dataset</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 space-y-3 bg-slate-900/40 rounded-2xl border border-slate-800/80">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-slate-300 text-sm">Your team has not locked a problem statement yet.</p>
                <Link
                  href="/problems"
                  className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-xl shadow-md"
                >
                  Browse & Lock Problem Statement
                </Link>
              </div>
            )}
          </div>

          {/* SUBMISSION STATUS CARD */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <FileText className="w-5 h-5 text-cyan-400" />
              <span>Project Submission Overview</span>
            </h2>

            {submission ? (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    <div>
                      <span className="text-sm font-bold text-white block">{submission.title}</span>
                      <span className="text-xs text-slate-400 font-mono">Submitted on {new Date(submission.submitted_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-semibold uppercase">
                    Status: {team.submission_status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block mb-1">GitHub Repository:</span>
                    <a href={submission.github_url} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline truncate block">
                      {submission.github_url}
                    </a>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-slate-500 block mb-1">Live Demo Link:</span>
                    <a href={submission.demo_link} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline truncate block">
                      {submission.demo_link}
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400 text-sm bg-slate-900/40 rounded-2xl border border-slate-800">
                No project submitted yet. Click &quot;Submit Project&quot; above to submit your GitHub repo and live demo link before the hackathon deadline.
              </div>
            )}
          </div>

          {/* ASK SENIOR ENGINEER PERSONA Q&A INTERACTIVE MODULE */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-cyan-500/30 space-y-6">
            <div className="flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-bold text-white">Ask Senior Engineer AI Persona</h2>
            </div>
            <p className="text-xs text-slate-400">
              Get immediate technical guidance or code review advice from our panel of Senior Engineer AI Personas.
            </p>

            <form onSubmit={handleAskPersona} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Select Judge Persona
                </label>
                <select
                  value={selectedPersona}
                  onChange={(e) => setSelectedPersona(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Data Quality Reviewer (Google Sr. Data Eng)">Google Sr. Data Engineer Persona</option>
                  <option value="ML Model Architect (Amazon Lead ML Eng)">Amazon Lead ML Engineer Persona</option>
                  <option value="Business Impact Analyst (Netflix Sr. Analyst)">Netflix Sr. Data Analyst Persona</option>
                  <option value="Code & Repo Reviewer (Microsoft Staff Eng)">Microsoft Staff Engineer Persona</option>
                </select>
              </div>

              <div>
                <input
                  type="text"
                  required
                  placeholder="Ask a technical question about your dataset, model metrics, or demo..."
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={askingPersona}
                className="px-5 py-2.5 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 font-bold text-xs rounded-xl flex items-center space-x-2 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{askingPersona ? 'Consulting Judge Persona...' : 'Ask Persona Judge'}</span>
              </button>
            </form>

            {personaChat.length > 0 && (
              <div className="space-y-3 pt-2">
                {personaChat.map((chat, i) => (
                  <div key={i} className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-400">{chat.persona}</span>
                      <span className="text-[10px] text-slate-500">Live Feedback</span>
                    </div>
                    <p className="text-slate-400 italic">&quot;{chat.question}&quot;</p>
                    <p className="text-slate-200 leading-relaxed font-medium bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">{chat.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI SCORECARD PREVIEW */}
          {analysis && (
            <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-purple-500/30 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <h2 className="text-lg font-bold text-white">AI Senior Engineer Scorecard</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Final Overall Score</span>
                  <span className="text-2xl font-extrabold gradient-text-accent font-mono">{analysis.final_score} / 100</span>
                </div>
              </div>

              {/* Agent Scores Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {Object.entries(analysis.agent_scores_json).map(([name, score]) => (
                  <div key={name} className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-medium block truncate">{name}</span>
                    <span className="text-lg font-extrabold text-white font-mono">{score as number}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: TEAM MEMBERS MANAGEMENT */}
        <div className="space-y-8">
          
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <Users className="w-5 h-5 text-purple-400" />
                <span>Team Roster</span>
              </h2>
              <span className="text-xs text-slate-400 font-mono">{members.length + 1} Members</span>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed">
              Record teammate names and technical roles. Teammates do not need separate accounts.
            </p>

            {/* Members List */}
            <div className="space-y-3">
              {/* Leader entry */}
              <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">{team.leader_name}</span>
                  <span className="text-[10px] text-indigo-300 font-semibold uppercase">Team Leader</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Account Owner</span>
              </div>

              {members.map((m, idx) => (
                <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">{m.member_name}</span>
                    <span className="text-[10px] text-cyan-400 font-semibold">{m.role_in_team}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveMember(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add Member Form */}
            <form onSubmit={handleAddMember} className="space-y-3 pt-4 border-t border-slate-800">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Add Teammate</h4>
              <input
                type="text"
                placeholder="Teammate Full Name"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />

              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="Data Engineer">Data Engineer</option>
                <option value="ML Engineer">ML Engineer</option>
                <option value="Data Analyst">Data Analyst</option>
                <option value="Full-Stack Dev">Full-Stack Dev</option>
                <option value="Research Lead">Research Lead</option>
              </select>

              <button
                type="submit"
                disabled={updatingMembers}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white rounded-xl transition-colors flex items-center justify-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Add Member to Roster</span>
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
