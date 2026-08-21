'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lightbulb, CheckCircle2, AlertTriangle, ShieldCheck, Send, Sparkles, FileText, Link2 } from 'lucide-react';

export default function Round1Page() {
  const [team, setTeam] = useState<any>(null);
  const [problemLocked, setProblemLocked] = useState<boolean>(true);
  const [settings, setSettings] = useState<any>(null);
  const [roundStatus, setRoundStatus] = useState<any>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [problemUnderstanding, setProblemUnderstanding] = useState('');
  const [approach, setApproach] = useState('');
  const [plan24h, setPlan24h] = useState('');
  const [pitchLink, setPitchLink] = useState('');

  // Deck Upload State
  const [deckUrl, setDeckUrl] = useState<string | null>(null);
  const [deckPages, setDeckPages] = useState<number | null>(null);
  const [deckFilename, setDeckFilename] = useState<string | null>(null);
  const [uploadingDeck, setUploadingDeck] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_team');
    if (!stored) {
      window.location.href = '/login';
      return;
    }

    try {
      const parsed = JSON.parse(stored);
      setTeam(parsed);
      loadRoundData(parsed.id);
    } catch (e) {
      window.location.href = '/login';
    }
  }, []);

  const loadRoundData = async (teamId: string) => {
    try {
      const res = await fetch(`/api/team/round/1?team_id=${teamId}`);
      const data = await res.json();

      setProblemLocked(data.problemLocked);
      if (data.settings) setSettings(data.settings);
      if (data.roundStatus) setRoundStatus(data.roundStatus);

      if (data.idea) {
        setTitle(data.idea.title || '');
        setProblemUnderstanding(data.idea.problem_understanding || '');
        setApproach(data.idea.approach || '');
        setPlan24h(data.idea.plan_24h || '');
        setPitchLink(data.idea.pitch_link || '');
        setDeckUrl(data.idea.deck_url || null);
        setDeckPages(data.idea.deck_pages || null);
        setDeckFilename(data.idea.deck_filename || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeckFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !team) return;

    // Client-side validations
    const fileName = file.name.toLowerCase();
    if (fileName.endsWith('.ppt') && !fileName.endsWith('.pptx')) {
      setMessage({ type: 'error', text: 'Old binary .ppt format detected. Please save and upload as .pptx or .pdf.' });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMessage({ type: 'error', text: `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds 50 MB limit.` });
      return;
    }

    setUploadingDeck(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('team_id', team.id);

      const res = await fetch('/api/team/round/1/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload presentation deck.');

      setDeckUrl(data.deck_url);
      setDeckPages(data.deck_pages);
      setDeckFilename(data.deck_filename);
      setMessage({ type: 'success', text: data.message || 'Presentation deck uploaded & analyzed successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Deck upload failed.' });
    } finally {
      setUploadingDeck(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch('/api/team/round/1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          title,
          problem_understanding: problemUnderstanding,
          approach,
          plan_24h: plan24h,
          pitch_link: pitchLink
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Round 1 submission.');
      }

      setMessage({ type: 'success', text: 'Round 1 Idea Presentation submitted successfully!' });
      loadRoundData(team.id);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'An error occurred during submission.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="flex items-center space-x-3 text-indigo-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Round 1 Submission Console...</span>
        </div>
      </div>
    );
  }

  const isOpen = settings?.round_1_open !== false;
  const isSubmitted = roundStatus?.status === 'submitted' || roundStatus?.status === 'scored';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* TOP BAR */}
        <div className="flex items-center justify-between">
          <Link
            href="/team/dashboard"
            className="inline-flex items-center space-x-2 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono text-indigo-400 bg-indigo-950/80 border border-indigo-800/60 px-3 py-1 rounded-full font-bold">
              Round 1 • 20% Weight
            </span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
              isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}>
              {isOpen ? '🟢 Open for Submission' : '🔒 Closed'}
            </span>
          </div>
        </div>

        {/* HEADER HERO */}
        <div className="glass-panel p-8 rounded-3xl border border-slate-800 bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-900 space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-3 py-1 rounded-full">
            <Lightbulb className="w-4 h-4" />
            <span>Idea Presentation Phase</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Round 1: Problem Understanding & Solution Architecture</h1>
          <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
            Present your analytical vision, technical roadmap, and dataset strategy. Our AI Senior Data Science judge will evaluate clarity, problem understanding, and feasibility.
          </p>
        </div>

        {/* LOCKED PROBLEM STATEMENT CHECK */}
        {!problemLocked && (
          <div className="p-6 rounded-2xl bg-amber-950/40 border border-amber-500/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-amber-200">Problem Statement Not Locked</h3>
                <p className="text-xs text-amber-300/80 mt-0.5">
                  You must claim an exclusive problem statement before submitting your Round 1 proposal.
                </p>
              </div>
            </div>
            <Link
              href="/team/problems"
              className="px-4 py-2.5 bg-amber-400 text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-300 transition whitespace-nowrap"
            >
              Select Problem Statement →
            </Link>
          </div>
        )}

        {/* FEEDBACK ALERT */}
        {message && (
          <div className={`p-4 rounded-2xl border flex items-center space-x-3 text-xs font-semibold ${
            message.type === 'success' ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300' : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* SUBMISSION FORM */}
        <form onSubmit={handleSubmit} className="glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Project Title *</span>
            </label>
            <input
              type="text"
              required
              disabled={!isOpen || !problemLocked}
              placeholder="e.g., Real-Time Fraud Sentinel & Predictive Analytics Engine"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>1. Problem Understanding & Domain Context *</span>
            </label>
            <p className="text-[11px] text-slate-400">Explain the core analytical challenge, business context, and target domain objectives.</p>
            <textarea
              rows={4}
              required
              disabled={!isOpen || !problemLocked}
              placeholder="Describe your understanding of the dataset challenges, anomaly patterns, and success metrics..."
              value={problemUnderstanding}
              onChange={(e) => setProblemUnderstanding(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>2. Technical Approach & Architecture *</span>
            </label>
            <p className="text-[11px] text-slate-400">Detail your data pipeline, machine learning models, feature engineering, and stack choice.</p>
            <textarea
              rows={4}
              required
              disabled={!isOpen || !problemLocked}
              placeholder="Specify algorithms (e.g. XGBoost, Isolation Forest), feature extraction methods, API setup..."
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 disabled:opacity-50"
            />
          </div>

          {/* PPT / PDF DECK UPLOAD BOX */}
          <div className="p-6 rounded-2xl border border-indigo-900/60 bg-gradient-to-br from-indigo-950/30 via-slate-900 to-slate-950 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Idea Presentation Deck (PPTX / PDF) *</span>
                </label>
                <p className="text-[11px] text-slate-400 mt-1">
                  Upload your slide deck (.pptx, .pdf, max 50 MB, 1 file). Powers 60% of Round 1 AI grading.
                </p>
              </div>
              <span className="text-[10px] font-mono bg-indigo-900/80 text-indigo-200 border border-indigo-700/50 px-2.5 py-1 rounded-full font-semibold">
                60% Weight
              </span>
            </div>

            {deckUrl ? (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-900/50 border border-emerald-700/50 flex items-center justify-center text-emerald-400 font-extrabold text-xs">
                    {deckPages ? `${deckPages}p` : 'PPT'}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white line-clamp-1">{deckFilename || 'Presentation_Deck'}</h4>
                    <p className="text-[11px] text-emerald-400 flex items-center space-x-2 mt-0.5">
                      <span>✓ Extracted {deckPages || 1} slides</span>
                      <span>•</span>
                      <a href={deckUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
                        Preview File
                      </a>
                    </p>
                  </div>
                </div>

                <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer transition">
                  <span>Replace Deck</span>
                  <input
                    type="file"
                    accept=".pptx,.pdf,.ppt,.key"
                    disabled={uploadingDeck || !isOpen || !problemLocked}
                    onChange={handleDeckFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="border-2 border-dashed border-indigo-800/60 hover:border-indigo-500/80 rounded-xl p-6 text-center space-y-3 transition bg-slate-900/50">
                <div className="mx-auto w-12 h-12 rounded-full bg-indigo-950 border border-indigo-800/80 flex items-center justify-center text-indigo-400">
                  {uploadingDeck ? (
                    <Sparkles className="w-6 h-6 animate-spin" />
                  ) : (
                    <FileText className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-200">
                    {uploadingDeck ? 'Extracting slide text & analyzing presentation...' : 'Click to select or drag & drop your PPTX / PDF'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Accepts .pptx, .pdf (Max size: 50 MB)</p>
                </div>
                <div>
                  <label className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md transition disabled:opacity-50">
                    <span>{uploadingDeck ? 'Uploading & Parsing...' : 'Browse File'}</span>
                    <input
                      type="file"
                      accept=".pptx,.pdf,.ppt,.key"
                      disabled={uploadingDeck || !isOpen || !problemLocked}
                      onChange={handleDeckFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <Link2 className="w-4 h-4 text-purple-400" />
              <span>Pitch Deck or Architecture Diagram Link (Optional)</span>
            </label>
            <p className="text-[11px] text-slate-400">Can be a Google Slides, Figma, Canva, or GitHub link.</p>
            <input
              type="url"
              disabled={!isOpen || !problemLocked}
              placeholder="https://docs.google.com/presentation/d/..."
              value={pitchLink}
              onChange={(e) => setPitchLink(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
            />
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            <span className="text-xs text-slate-400">
              {isSubmitted ? '✅ Round 1 Submitted. You can update your submission anytime while Round 1 remains open.' : 'Ready to submit Round 1 idea?'}
            </span>

            <button
              type="submit"
              disabled={submitting || !isOpen || !problemLocked}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span>Saving Round 1...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isSubmitted ? 'Update Round 1 Submission' : 'Submit Round 1 Idea'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
