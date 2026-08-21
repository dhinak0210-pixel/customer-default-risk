'use client';

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Rocket, Sparkles, Terminal, Globe, HelpCircle, CheckCircle2, Copy, ExternalLink, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export default function DeployHelpPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        
        {/* TOP BAR */}
        <div className="flex items-center justify-between">
          <Link
            href="/team/round/3"
            className="inline-flex items-center space-x-2 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Round 3 Submission</span>
          </Link>

          <span className="text-xs font-mono text-cyan-400 bg-cyan-950/80 border border-cyan-800/60 px-3 py-1 rounded-full font-bold">
            🚀 5-Min Deployment Guide
          </span>
        </div>

        {/* HERO BANNER */}
        <div className="glass-panel p-8 rounded-3xl border border-indigo-500/40 bg-gradient-to-r from-indigo-950/50 via-purple-950/30 to-slate-900 space-y-4 shadow-2xl">
          <div className="inline-flex items-center space-x-2 text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-3 py-1 rounded-full">
            <Sparkles className="w-4 h-4" />
            <span>Optional Live Demo Bonus (+10 Points)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">5-Minute Data App Quick Deploy Guide</h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-3xl">
            Want to submit a live web app for a Playwright browser audit? Here are 4 fast, free deployment paths for Streamlit, Gradio, Hugging Face, Vercel, and Kaggle.
          </p>
        </div>

        {/* REASSURANCE NOTICE */}
        <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 flex items-start space-x-3 text-emerald-200">
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h3 className="font-bold text-sm text-emerald-300">Remember: Live Demo URL is 100% Optional!</h3>
            <p className="leading-relaxed">
              If you do not have time to deploy a live app, simply submit your public GitHub repository, Jupyter Notebooks, or PDF outputs in Round 3. You will be evaluated at 100% full weight with no deduction!
            </p>
          </div>
        </div>

        {/* DEPLOYMENT GUIDES GRID */}
        <div className="space-y-8">
          
          {/* GUIDE 1: STREAMLIT */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-red-950 border border-red-500/40 text-red-400 font-bold text-sm flex items-center justify-center font-mono">1</span>
                <div>
                  <h2 className="text-lg font-bold text-white">Streamlit Community Cloud (Python • 5 Mins)</h2>
                  <p className="text-xs text-slate-400">Best for Python data science, pandas, matplotlib, xgboost & scikit-learn</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
                100% Free
              </span>
            </div>

            <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside">
              <li>Push your code to GitHub with an <code className="text-cyan-300 bg-slate-900 px-1.5 py-0.5 rounded">app.py</code> and <code className="text-cyan-300 bg-slate-900 px-1.5 py-0.5 rounded">requirements.txt</code>.</li>
              <li>Go to <a href="https://share.streamlit.io" target="_blank" rel="noreferrer" className="text-cyan-400 underline inline-flex items-center space-x-1 font-bold"><span>share.streamlit.io</span> <ExternalLink className="w-3 h-3" /></a> and sign in with GitHub.</li>
              <li>Click <strong>New App</strong> → Select your repository & main file (<code className="text-cyan-300">app.py</code>) → Click <strong>Deploy!</strong></li>
              <li>Copy your live URL (e.g. <code className="text-cyan-300">https://my-team-app.streamlit.app</code>) and paste into Round 3!</li>
            </ol>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono">
                <span>Sample requirements.txt</span>
                <button
                  onClick={() => copyCode('req', 'streamlit\npandas\nscikit-learn\nxgboost\nmatplotlib')}
                  className="text-cyan-400 hover:underline flex items-center space-x-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedId === 'req' ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="text-xs text-slate-300 font-mono">streamlit&#10;pandas&#10;scikit-learn&#10;xgboost&#10;matplotlib</pre>
            </div>
          </div>

          {/* GUIDE 2: HUGGING FACE SPACES */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-amber-950 border border-amber-500/40 text-amber-400 font-bold text-sm flex items-center justify-center font-mono">2</span>
                <div>
                  <h2 className="text-lg font-bold text-white">Hugging Face Spaces (Gradio / Streamlit • 5 Mins)</h2>
                  <p className="text-xs text-slate-400">Best for ML models, PyTorch, Transformers, LLM analysis & Gradio UIs</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
                100% Free
              </span>
            </div>

            <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside">
              <li>Visit <a href="https://huggingface.co/spaces" target="_blank" rel="noreferrer" className="text-cyan-400 underline inline-flex items-center space-x-1 font-bold"><span>huggingface.co/spaces</span> <ExternalLink className="w-3 h-3" /></a> and create a new Space.</li>
              <li>Choose <strong>Gradio</strong> or <strong>Streamlit</strong> as your Space SDK.</li>
              <li>Upload your Python script and <code className="text-cyan-300">requirements.txt</code> directly via HF web editor or git push.</li>
              <li>Copy your public Space URL (e.g. <code className="text-cyan-300">https://huggingface.co/spaces/username/space-name</code>).</li>
            </ol>
          </div>

          {/* GUIDE 3: VERCEL */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/40 text-purple-400 font-bold text-sm flex items-center justify-center font-mono">3</span>
                <div>
                  <h2 className="text-lg font-bold text-white">Vercel (Next.js / React / Node.js • 3 Mins)</h2>
                  <p className="text-xs text-slate-400">Best for custom full-stack web applications & dashboards</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
                100% Free
              </span>
            </div>

            <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside">
              <li>Push your Next.js or React code to GitHub.</li>
              <li>Log into <a href="https://vercel.com" target="_blank" rel="noreferrer" className="text-cyan-400 underline inline-flex items-center space-x-1 font-bold"><span>vercel.com</span> <ExternalLink className="w-3 h-3" /></a> and import your GitHub repo.</li>
              <li>Click <strong>Deploy</strong> (Vercel automatically detects Next.js build settings).</li>
              <li>Copy your <code className="text-cyan-300">.vercel.app</code> deployment link!</li>
            </ol>
          </div>

          {/* GUIDE 4: KAGGLE / COLAB */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 font-bold text-sm flex items-center justify-center font-mono">4</span>
                <div>
                  <h2 className="text-lg font-bold text-white">Public Interactive Notebook (Colab / Kaggle • 2 Mins)</h2>
                  <p className="text-xs text-slate-400">Best if you built your entire solution inside Google Colab or Kaggle</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
                Mode C Support
              </span>
            </div>

            <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside">
              <li>Open your Google Colab or Kaggle Notebook.</li>
              <li>Click <strong>Share</strong> → Change permissions to <strong>"Anyone with the link can view"</strong>.</li>
              <li>Paste the link into <strong>Mode C (Deliverable Links)</strong> in Round 3 submission form.</li>
            </ol>
          </div>

        </div>

        {/* BOTTOM CTA */}
        <div className="text-center pt-4">
          <Link
            href="/team/round/3"
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 text-white font-bold text-sm shadow-xl hover:opacity-90 transition inline-flex items-center space-x-2"
          >
            <Rocket className="w-4 h-4" />
            <span>Return to Round 3 Submission Console</span>
          </Link>
        </div>

      </main>
    </div>
  );
}
