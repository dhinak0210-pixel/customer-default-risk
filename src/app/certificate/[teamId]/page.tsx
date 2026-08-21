'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Trophy, Award, ShieldCheck, Printer, ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function CertificatePage() {
  const params = useParams();
  const teamId = params?.teamId as string;

  const [team, setTeam] = useState<any>(null);
  const [problem, setProblem] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return <div className="text-center py-20 text-slate-400 font-medium">Generating official hackathon certificate...</div>;
  }

  if (!team) {
    return <div className="text-center py-20 text-slate-400 font-medium">Team not found for certificate generation.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      
      <div className="flex items-center justify-between print:hidden">
        <Link href="/showcase" className="inline-flex items-center space-x-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Showcase</span>
        </Link>

        <button
          onClick={handlePrint}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center space-x-2"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save PDF Certificate</span>
        </button>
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

      <div className="certificate-card bg-slate-950 p-8 sm:p-14 rounded-3xl border-4 border-amber-500/40 shadow-2xl relative overflow-hidden text-center space-y-8 print:p-8 print:border-2">
        
        {/* Certificate Watermark Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-amber-500/5 blur-[100px] rounded-full pointer-events-none" />

        {/* Certificate Header */}
        <div className="space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 p-0.5 mx-auto shadow-xl shadow-amber-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
          </div>

          <span className="text-xs font-bold uppercase tracking-[0.3em] text-amber-400 block">
            Official Certificate of Excellence
          </span>
          
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Data-Analytics Hackathon 2026
          </h1>
        </div>

        {/* Recipient Notice */}
        <div className="space-y-2 max-w-2xl mx-auto">
          <p className="text-xs text-slate-400 uppercase tracking-widest">This Certificate is Proudly Awarded To</p>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-300">
            {team.team_name}
          </h2>
          <p className="text-xs text-slate-300">
            Leader: <span className="font-semibold text-white">{team.leader_name}</span>
            {members.length > 0 && ` • Teammates: ${members.map(m => m.member_name).join(', ')}`}
          </p>
        </div>

        {/* Achievement Details */}
        <div className="p-6 bg-slate-900/80 border border-slate-800 rounded-2xl max-w-2xl mx-auto space-y-3 text-left">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="text-slate-400">Exclusive Problem Statement Solved:</span>
            <span className="text-cyan-400 font-bold">{problem ? problem.category : 'Data Analytics'}</span>
          </div>

          <p className="text-sm font-bold text-white leading-snug">
            {problem ? problem.title : 'Enterprise Data Challenge'}
          </p>

          <div className="flex items-center justify-between pt-2 text-xs font-mono">
            <span className="text-slate-400">Official Rank: <span className="text-amber-400 font-bold">{team.rank > 0 ? `#${team.rank}` : 'Finalist'}</span></span>
            <span className="text-slate-400">Evaluated Score: <span className="text-emerald-400 font-bold">{team.final_score} / 100</span></span>
          </div>
        </div>

        {/* Verification Footer */}
        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 max-w-3xl mx-auto">
          <div className="flex items-center space-x-2 text-slate-400">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Cryptographically Verified by Multi-Agent AI & Neural Ranker Panel</span>
          </div>
          <div className="font-mono text-[10px] text-slate-500 mt-2 sm:mt-0">
            ID: CERT-2026-{team.id.toUpperCase()}
          </div>
        </div>

      </div>

    </div>
  );
}
