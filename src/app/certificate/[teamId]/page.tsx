'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Trophy, Award, ShieldCheck, Printer, ArrowLeft, Sparkles, Share2, Check, Medal, Building2 } from 'lucide-react';
import Link from 'next/link';

export default function CertificatePage() {
  const params = useParams();
  const teamId = params?.teamId as string;

  const [team, setTeam] = useState<any>(null);
  const [problem, setProblem] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (teamId) {
      fetchCertificateData();
    }
  }, [teamId]);

  const fetchCertificateData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/team?team_id=${teamId}`);
      const data = await res.json();
      if (data.team) {
        setTeam(data.team);
        setProblem(data.problem);
        setMembers(data.members || []);
        setAnalysis(data.analysis);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-amber-400 border-t-transparent" />
          <p className="text-slate-400 text-sm font-medium">Generating official hackathon certificate...</p>
        </div>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
        <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-3xl max-w-md w-full space-y-4">
          <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
          <h2 className="text-xl font-bold text-white">Certificate Not Found</h2>
          <p className="text-slate-400 text-xs">Invalid team identifier or certificate not generated yet.</p>
          <Link href="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const rank = team.rank || (analysis?.rank) || 0;
  const score = team.final_score ?? (analysis?.final_score) ?? 85;

  const rankTitle = rank === 1 ? '1st Place 🥇 Gold Medal Winner' :
                    rank === 2 ? '2nd Place 🥈 Silver Medal Winner' :
                    rank === 3 ? '3rd Place 🥉 Bronze Medal Winner' :
                    `Top Finalist (${score}/100)`;

  const verificationCode = `HACK-2026-${team.id.substring(0, 8).toUpperCase()}`;
  const issueDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric' });

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6 font-sans">
      
      {/* TOP NAVIGATION & ACTION BAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <Link 
          href="/showcase" 
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Showcase</span>
        </Link>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleShare}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-cyan-400" />}
            <span>{copied ? 'Link Copied!' : 'Share Certificate'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition flex items-center space-x-2"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF Certificate</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE CERTIFICATE CARD */}
      <style jsx global>{`
        @media print {
          body {
            background-color: #020617 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          nav, header, footer, .print\\:hidden {
            display: none !important;
          }
          .certificate-card {
            border: 4px solid #f59e0b !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      <div className="certificate-card bg-slate-950 p-8 sm:p-14 rounded-3xl border-4 border-amber-500/40 shadow-2xl relative overflow-hidden text-center space-y-8 backdrop-blur-xl">
        
        {/* Certificate Watermark Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-amber-500/5 blur-[120px] rounded-full pointer-events-none" />

        {/* Top Header Badge */}
        <div className="space-y-3 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 p-0.5 mx-auto shadow-xl shadow-amber-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
          </div>

          <div className="inline-flex items-center space-x-2 text-[11px] font-mono text-amber-300 bg-amber-950/80 border border-amber-800/60 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Verification Code: {verificationCode} • Issued: {issueDate}</span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Official Hackathon Certificate & Medal Award
          </h1>
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-semibold">
            Data Analytics Hackathon • Official Certificate • Exclusive Problem Solved
          </p>
        </div>

        {/* Recipient Notice */}
        <div className="space-y-3 max-w-3xl mx-auto relative z-10 py-2">
          <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold">This Certificate is Proudly Awarded To</p>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300 drop-shadow-md">
            {team.team_name}
          </h2>
          <div className="text-xs text-slate-300 flex items-center justify-center gap-2 flex-wrap">
            <span>Team Leader: <strong className="text-white font-bold">{team.leader_name}</strong></span>
            {members.length > 0 && (
              <>
                <span className="text-slate-600">•</span>
                <span>Members ({members.length}): <strong className="text-slate-200">{members.map(m => m.member_name).join(', ')}</strong></span>
              </>
            )}
          </div>
        </div>

        {/* Achievement Details Card */}
        <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl max-w-2xl mx-auto space-y-4 text-left shadow-xl relative z-10">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-3">
            <span className="text-slate-400 font-medium">Problem Category:</span>
            <span className="text-cyan-400 font-bold bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-full">
              {problem ? problem.category : 'Data Analytics & ML'}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider block">Solved Problem Statement</span>
            <p className="text-sm font-bold text-white leading-snug">
              {problem ? problem.title : 'Enterprise Data Challenge'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800/80 text-xs font-mono">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 text-[10px] block uppercase">Final Score</span>
              <span className="text-emerald-400 font-extrabold text-lg">{score} <span className="text-xs text-slate-500 font-normal">/ 100</span></span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 text-[10px] block uppercase">Rank Placement</span>
              <span className="text-amber-400 font-extrabold text-sm flex items-center gap-1 mt-0.5">
                <Medal className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{rankTitle}</span>
              </span>
            </div>
          </div>
        </div>

        {/* AI & Playwright Certification Footer */}
        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 max-w-3xl mx-auto gap-4 relative z-10">
          <div className="flex items-center space-x-2 text-left">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs text-slate-300">
              Certified by <strong>7-Factor AI Judge Engine</strong> (Google, Amazon, Netflix, Microsoft Personas) & <strong>Playwright Functional Audit</strong>.
            </span>
          </div>
          
          <div className="font-mono text-[11px] text-slate-500 shrink-0">
            Official Hackathon Platform Verified ✓
          </div>
        </div>

      </div>

    </div>
  );
}
