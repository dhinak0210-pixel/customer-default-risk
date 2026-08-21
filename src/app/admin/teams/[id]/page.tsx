'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Shield,
  FileText,
  GitBranch,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ExternalLink,
  Layers,
  Image as ImageIcon,
  UserCheck,
  Eye,
  Award,
  Terminal,
  Info,
  Check,
  X,
  AlertCircle
} from 'lucide-react';

export default function AdminTeamArtifactsPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  useEffect(() => {
    fetchArtifacts();
  }, [params.id]);

  const fetchArtifacts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/teams/${params.id}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load team artifacts.');
      }
      setData(json.artifacts);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="flex items-center space-x-3 text-purple-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Read-Only Artifact Dashboard...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-rose-900/60 bg-slate-900 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-xl font-bold text-white">Error Loading Team Data</h2>
          <p className="text-xs text-slate-400">{error || 'Team not found.'}</p>
          <Link
            href="/admin/teams"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Teams List</span>
          </Link>
        </div>
      </div>
    );
  }

  const { team, problem_statement, members, round_1_idea, round_2_progress, round_3_final, round_statuses, analysis } = data;

  const rawMatrix = analysis?.verified_vs_claimed || {};
  const verifiedVsClaimed = {
    demo: {
      claimed: rawMatrix.demo?.claimed || round_3_final?.demo_url || 'None',
      verified: rawMatrix.demo?.verified || 'Unverified',
      status: rawMatrix.demo?.status || 'SKIPPED',
      details: rawMatrix.demo?.details || 'N/A'
    },
    repo: {
      claimed: rawMatrix.repo?.claimed || round_3_final?.github_url || 'None',
      verified: rawMatrix.repo?.verified || 'Unverified',
      status: rawMatrix.repo?.status || 'SKIPPED',
      details: rawMatrix.repo?.details || 'N/A'
    },
    problem_match: {
      claimed: rawMatrix.problem_match?.claimed || problem_statement?.title || 'N/A',
      verified: rawMatrix.problem_match?.verified || 'Unverified',
      status: rawMatrix.problem_match?.status || 'SKIPPED',
      details: rawMatrix.problem_match?.details || 'N/A'
    }
  };

  const rawFlags = analysis?.anomaly_flags_detailed || analysis?.anomaly_flags || analysis?.anomaly_flags_json || [];
  const anomalyFlagsDetailed = Array.isArray(rawFlags)
    ? rawFlags.map((f: any) => {
        if (typeof f === 'object' && f !== null) {
          const flagText = f.flag || f.type || f.note || JSON.stringify(f);
          const flagLower = String(flagText).toLowerCase();
          const severity = f.severity || (flagLower.includes('similarity') || flagLower.includes('unreachable') || flagLower.includes('fail') ? 'HIGH' : 'MEDIUM');
          return { flag: flagText, severity };
        }
        const flagStr = String(f || '');
        const flagLower = flagStr.toLowerCase();
        const severity = flagLower.includes('similarity') || flagLower.includes('unreachable') || flagLower.includes('fail') ? 'HIGH' : 'MEDIUM';
        return { flag: flagStr, severity };
      })
    : [];


  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 space-y-8 font-sans selection:bg-purple-500/30">
      {/* HEADER BAR */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/80">
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/teams"
            className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Back to Teams"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-indigo-950 text-indigo-300 border border-indigo-800">
                Read-Only Inspection Mode
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-rose-950 text-rose-300 border border-rose-800 flex items-center gap-1">
                <Lock className="w-3 h-3" /> No Edit Access
              </span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1 flex items-center gap-2">
              <span>{team.team_name}</span>
              {team.voided && (
                <span className="text-xs font-mono font-bold bg-rose-950 text-rose-400 border border-rose-800 px-2 py-0.5 rounded-full">
                  VOIDED
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Leader: <strong className="text-slate-200">{team.leader_name}</strong> ({team.leader_email}) • Phone: {team.phone || 'N/A'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4 text-right">
          <div className="px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Overall Rank</span>
            <span className="text-xl font-black text-amber-400 font-mono">
              {team.rank ? `#${team.rank}` : 'Unranked'}
            </span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Final Score</span>
            <span className="text-xl font-black text-purple-300 font-mono">
              {team.final_score !== null && team.final_score !== undefined ? `${team.final_score} / 100` : 'Pending'}
            </span>
          </div>
        </div>
      </div>

      {/* WRITTEN LLM JUSTIFICATION BANNER */}
      {analysis?.written_justification && (
        <div className="max-w-7xl mx-auto glass-panel p-6 rounded-3xl border border-purple-800/50 bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/40 space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-purple-400">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Official Judge Score Justification</span>
          </div>
          <p className="text-sm text-purple-100/90 leading-relaxed font-medium">
            "{analysis.written_justification}"
          </p>
        </div>
      )}

      {/* VERIFIED VS CLAIMED MATRIX */}
      <div className="max-w-7xl mx-auto glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>Verified vs. Claimed Deliverables Matrix</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
                <th className="p-3">Deliverable</th>
                <th className="p-3">Team Claimed</th>
                <th className="p-3">Agent Verified Status</th>
                <th className="p-3">Details / Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              <tr>
                <td className="p-3 font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" /> Live Demo URL
                </td>
                <td className="p-3 font-mono text-slate-300 truncate max-w-xs">{verifiedVsClaimed.demo.claimed}</td>
                <td className="p-3">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    verifiedVsClaimed.demo.status === 'VERIFIED' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' :
                    verifiedVsClaimed.demo.status === 'FAILED' ? 'bg-rose-950 text-rose-300 border-rose-800' :
                    'bg-slate-900 text-slate-400 border-slate-800'
                  }`}>
                    {verifiedVsClaimed.demo.verified}
                  </span>
                </td>
                <td className="p-3 text-slate-400">{verifiedVsClaimed.demo.details}</td>
              </tr>

              <tr>
                <td className="p-3 font-bold text-white flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-purple-400" /> GitHub Repository
                </td>
                <td className="p-3 font-mono text-slate-300 truncate max-w-xs">{verifiedVsClaimed.repo.claimed}</td>
                <td className="p-3">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    verifiedVsClaimed.repo.status === 'VERIFIED' ? 'bg-purple-950 text-purple-300 border-purple-800' :
                    'bg-amber-950 text-amber-300 border-amber-800'
                  }`}>
                    {verifiedVsClaimed.repo.verified}
                  </span>
                </td>
                <td className="p-3 text-slate-400">{verifiedVsClaimed.repo.details}</td>
              </tr>

              <tr>
                <td className="p-3 font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-cyan-400" /> Problem & Metric Match
                </td>
                <td className="p-3 font-mono text-slate-300 truncate max-w-xs">{verifiedVsClaimed.problem_match.claimed}</td>
                <td className="p-3">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    verifiedVsClaimed.problem_match.status === 'VERIFIED' ? 'bg-cyan-950 text-cyan-300 border-cyan-800' :
                    'bg-amber-950 text-amber-300 border-amber-800'
                  }`}>
                    {verifiedVsClaimed.problem_match.verified}
                  </span>
                </td>
                <td className="p-3 text-slate-400">{verifiedVsClaimed.problem_match.details}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT 2 COLUMNS: ROUND ARTIFACTS */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* PROBLEM STATEMENT SUMMARY CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-cyan-900/40 bg-gradient-to-br from-cyan-950/20 via-slate-900 to-slate-950 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono uppercase text-cyan-400 bg-cyan-950 border border-cyan-800 px-3 py-1 rounded-full">
                Locked Problem Statement
              </span>
              {problem_statement && (
                <span className="text-xs font-semibold text-slate-400 font-mono">ID: {problem_statement.id}</span>
              )}
            </div>
            {problem_statement ? (
              <div>
                <h3 className="text-lg font-bold text-white">{problem_statement.title}</h3>
                <p className="text-slate-300 text-xs mt-1 leading-relaxed line-clamp-3">
                  {problem_statement.description}
                </p>
              </div>
            ) : (
              <p className="text-slate-500 text-xs italic">No problem statement locked yet.</p>
            )}
          </div>

          {/* ROUND 1 ARTIFACTS CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-indigo-900/40 bg-slate-900/60 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Round 1: Idea Proposal & Presentation Deck</h3>
                  <p className="text-xs text-slate-400">Conceptual foundation, problem alignment & slide deck</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-950 border border-indigo-800 px-2.5 py-1 rounded-full">
                Weight 20%
              </span>
            </div>

            {round_1_idea ? (
              <div className="space-y-5">
                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block">Proposal Title</span>
                  <p className="text-sm font-semibold text-white mt-1">{round_1_idea.title}</p>
                </div>

                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block">Problem Understanding</span>
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 mt-1 whitespace-pre-wrap leading-relaxed">
                    {round_1_idea.problem_understanding}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block">Technical Approach</span>
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 mt-1 whitespace-pre-wrap leading-relaxed">
                    {round_1_idea.approach}
                  </div>
                </div>

                {/* PRESENTATION DECK VIEWER */}
                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block mb-2">Presentation Deck</span>
                  {round_1_idea.deck_url ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-indigo-950/40 border border-indigo-800/60 text-xs">
                        <span className="text-slate-200 font-semibold truncate">
                          📄 {round_1_idea.deck_filename || 'Presentation_Deck.pdf'} ({round_1_idea.deck_pages || 1} slides)
                        </span>
                        <a
                          href={round_1_idea.deck_url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl inline-flex items-center space-x-1 transition"
                        >
                          <span>Open Fullscreen</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <div className="w-full h-80 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                        <iframe
                          src={`${round_1_idea.deck_url}#toolbar=0`}
                          className="w-full h-full border-0"
                          sandbox="allow-scripts allow-same-origin"
                          title="Presentation Deck Preview"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic p-3 rounded-xl bg-slate-950/50 border border-slate-850">
                      No presentation deck uploaded for Round 1.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No Round 1 submission recorded.</p>
            )}
          </div>

          {/* ROUND 2 ARTIFACTS CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-cyan-900/40 bg-slate-900/60 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-800">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Round 2: Midway Implementation Milestone</h3>
                  <p className="text-xs text-slate-400">Progress slider, work completed, blockers & partial charts</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-300 bg-cyan-950 border border-cyan-800 px-2.5 py-1 rounded-full">
                Weight 30%
              </span>
            </div>

            {round_2_progress ? (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">Self-Reported Completion Rate:</span>
                    <span className="font-mono font-black text-cyan-300 text-sm">
                      {round_2_progress.completion_percent}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full transition-all"
                      style={{ width: `${round_2_progress.completion_percent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block">Work Completed So Far</span>
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 mt-1 whitespace-pre-wrap leading-relaxed">
                    {round_2_progress.done_so_far}
                  </div>
                </div>

                {round_2_progress.blockers && (
                  <div>
                    <span className="text-[11px] uppercase font-bold text-amber-400 block">Reported Blockers</span>
                    <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 mt-1 whitespace-pre-wrap leading-relaxed">
                      {round_2_progress.blockers}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No Round 2 milestone progress recorded.</p>
            )}
          </div>

          {/* ROUND 3 ARTIFACTS CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-purple-900/40 bg-slate-900/60 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-purple-950 text-purple-400 border border-purple-800">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Round 3: Final Output & Deliverables</h3>
                  <p className="text-xs text-slate-400">GitHub repository, live demo link, output photos & deliverables</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-purple-300 bg-purple-950 border border-purple-800 px-2.5 py-1 rounded-full">
                Weight 50%
              </span>
            </div>

            {round_3_final ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {round_3_final.github_url && (
                    <a
                      href={round_3_final.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-purple-500/60 flex items-center justify-between group transition"
                    >
                      <div className="flex items-center space-x-3">
                        <GitBranch className="w-5 h-5 text-purple-400" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">GitHub Repository</span>
                          <span className="text-xs font-mono text-purple-300 group-hover:underline truncate block max-w-[180px]">
                            {round_3_final.github_url}
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-purple-400 transition" />
                    </a>
                  )}

                  {round_3_final.demo_url && (
                    <a
                      href={round_3_final.demo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-emerald-500/60 flex items-center justify-between group transition"
                    >
                      <div className="flex items-center space-x-3">
                        <Globe className="w-5 h-5 text-emerald-400" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Live Web Application</span>
                          <span className="text-xs font-mono text-emerald-300 group-hover:underline truncate block max-w-[180px]">
                            {round_3_final.demo_url}
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition" />
                    </a>
                  )}
                </div>

                <div>
                  <span className="text-[11px] uppercase font-bold text-slate-400 block">Final Output Description</span>
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 mt-1 whitespace-pre-wrap leading-relaxed">
                    {round_3_final.final_description}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No Round 3 final submission recorded.</p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: TEAM METADATA, ANOMALY PANEL & AI SCORING SUMMARY */}
        <div className="space-y-8">
          
          {/* ANOMALY & ORIGINALITY PANEL */}
          <div className="glass-panel p-6 rounded-3xl border border-amber-900/40 bg-slate-900/60 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-400" />
              <span>Anomaly & Originality Safeguards</span>
            </h3>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Originality Score:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {analysis?.originality_score ?? 85} / 100
              </span>
            </div>

            {anomalyFlagsDetailed.length > 0 ? (
              <div className="space-y-2">
                <span className="text-[11px] uppercase font-bold text-slate-400 block">Detected Anomaly Flags</span>
                {anomalyFlagsDetailed.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
                      item.severity === 'HIGH'
                        ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                        : item.severity === 'MEDIUM'
                        ? 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="font-medium">{item.flag}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
                      item.severity === 'HIGH' ? 'bg-rose-900 text-rose-200' : 'bg-amber-900 text-amber-200'
                    }`}>
                      {item.severity}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-400/90 font-medium bg-emerald-950/30 border border-emerald-900/50 p-3 rounded-2xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Zero anomaly or plagiarism flags detected for this team.</span>
              </p>
            )}
          </div>

          {/* AI JUDGING AUDIT SCORECARD */}
          {analysis && (
            <div className="glass-panel p-6 rounded-3xl border border-purple-900/40 bg-gradient-to-br from-purple-950/20 via-slate-900 to-slate-950 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-400" />
                <span>AI Persona Audit Breakdown</span>
              </h3>

              {analysis.engineer_feedback_json && (
                <div className="space-y-3">
                  {Object.entries(analysis.engineer_feedback_json).map(([engKey, item]: [string, any]) => (
                    <div key={engKey} className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-850 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-200 capitalize">{engKey}</span>
                        <span className="font-mono text-purple-300">{item.score}/100</span>
                      </div>
                      <p className="text-slate-400 text-[11px] leading-relaxed">{item.feedback}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TEAM MEMBERS CARD */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-cyan-400" />
              <span>Registered Team Members</span>
            </h3>

            {Array.isArray(members) && members.length > 0 ? (
              <ul className="space-y-2.5">
                {members.map((m: any) => (
                  <li key={m.id} className="p-3 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-white block">{m.member_name}</span>
                      <span className="text-[10px] text-slate-400">{m.role_in_team}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">Member</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">No additional team members listed.</p>
            )}
          </div>
        </div>
      </div>

      {/* LIGHTBOX MODAL FOR OUTPUT PHOTOS */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="max-w-4xl w-full p-2 glass-panel rounded-3xl border border-slate-800 relative">
            <img src={selectedPhoto} alt="Full preview" className="w-full h-auto max-h-[85vh] object-contain rounded-2xl" />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 px-3 py-1 bg-slate-900/80 text-white font-bold text-xs rounded-xl border border-slate-700 hover:bg-slate-800 transition"
            >
              ✕ Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
