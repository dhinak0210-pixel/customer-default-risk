import React from 'react';
import { ShieldCheck, Cpu, Code2, Sparkles } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/90 text-slate-400 text-xs py-10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          <div>
            <div className="flex items-center space-x-2 text-slate-200 font-bold text-base mb-3">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <span>Data-Analytics Hackathon Platform</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Designed for hackathon teams with problem exclusivity, team leader authentication, and senior-engineer persona AI judging.
            </p>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs tracking-wider uppercase mb-3">Core Stack ($0 Cost)</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Next.js App Router (Vercel)</li>
              <li>• Supabase / PostgreSQL Architecture</li>
              <li>• Google Gemini API (Vision & Embeddings)</li>
              <li>• Playwright Headless Browser Agent</li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs tracking-wider uppercase mb-3">AI Engineer Panel</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Data Quality (Sr. Data Engineer @ Google)</li>
              <li>• ML Architecture (Lead ML Eng @ Amazon)</li>
              <li>• Business Impact (Sr. Analyst @ Netflix)</li>
              <li>• Code & Repo (Staff Engineer @ Microsoft)</li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs tracking-wider uppercase mb-3">Security & Integrity</h4>
            <div className="space-y-2">
              <div className="flex items-start space-x-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Atomic database constraints guarantee strict single-team problem statement locking.</span>
              </div>
            </div>
          </div>

        </div>

        <div className="pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-slate-500">
          <p>© 2026 Data Analytics Hackathon Platform. All rights reserved.</p>
          <div className="flex items-center space-x-4 mt-2 sm:mt-0">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              System Operational • Dynamic Exclusive Problems Live
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
