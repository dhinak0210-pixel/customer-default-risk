'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Activity, CheckCircle2, AlertTriangle, Send, Sparkles, Image as ImageIcon, Sliders, AlertCircle, Lock, Upload, X, Loader2 } from 'lucide-react';

export default function Round2Page() {
  const [team, setTeam] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [roundStatus, setRoundStatus] = useState<any>(null);
  const [round1Completed, setRound1Completed] = useState<boolean | null>(null);

  // Form fields
  const [completionPercent, setCompletionPercent] = useState<number>(50);
  const [doneSoFar, setDoneSoFar] = useState('');
  const [blockers, setBlockers] = useState('');
  const [photoInputs, setPhotoInputs] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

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
      const res = await fetch(`/api/team/round/2?team_id=${teamId}`);
      const data = await res.json();

      if (data.settings) setSettings(data.settings);
      if (data.roundStatus) setRoundStatus(data.roundStatus);
      if (data.round1Completed !== undefined) setRound1Completed(data.round1Completed);

      if (data.progress) {
        setCompletionPercent(data.progress.completion_percent ?? 50);
        setDoneSoFar(data.progress.done_so_far || '');
        setBlockers(data.progress.blockers || '');
        if (Array.isArray(data.progress.partial_photos) && data.progress.partial_photos.length > 0) {
          setPhotoInputs(data.progress.partial_photos.filter(Boolean));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !team) return;

    if (photoInputs.length >= 6) {
      alert('Maximum of 6 screenshot images allowed.');
      return;
    }

    setUploadingImage(true);
    setMessage(null);

    const remainingSlots = 6 - photoInputs.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);
    const newUploadedUrls: string[] = [];

    for (const file of filesToUpload) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('team_id', team.id);

        const res = await fetch('/api/team/upload-image', {
          method: 'POST',
          body: formData
        });

        const data = await res.json();
        if (res.ok && data.url) {
          newUploadedUrls.push(data.url);
        } else {
          alert(data.error || `Failed to upload image ${file.name}`);
        }
      } catch (err: any) {
        console.error('Error uploading screenshot file:', err);
      }
    }

    if (newUploadedUrls.length > 0) {
      setPhotoInputs(prev => [...prev, ...newUploadedUrls].slice(0, 6));
    }
    setUploadingImage(false);
    e.target.value = '';
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setPhotoInputs(photoInputs.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAddManualUrl = () => {
    const url = prompt('Enter screenshot or plot image URL (https://...):');
    if (url && url.trim()) {
      if (photoInputs.length < 6) {
        setPhotoInputs([...photoInputs, url.trim()]);
      } else {
        alert('Maximum of 6 screenshot images allowed.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    setSubmitting(true);
    setMessage(null);

    const validPhotos = photoInputs.map(p => p.trim()).filter(Boolean);

    try {
      const res = await fetch('/api/team/round/2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          completion_percent: completionPercent,
          done_so_far: doneSoFar,
          blockers,
          partial_photos: validPhotos
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Round 2 progress.');
      }

      setMessage({ type: 'success', text: 'Round 2 Progress updated successfully!' });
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
        <div className="flex items-center space-x-3 text-cyan-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Round 2 Progress Console...</span>
        </div>
      </div>
    );
  }

  if (round1Completed === false) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-rose-900/60 bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-950 border border-rose-800 flex items-center justify-center mx-auto text-rose-400">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-white">Round 1 Submission Required</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            You cannot move to Round 2 until Round 1 is completed. Please complete and submit your Round 1 Idea Proposal & Presentation Deck first.
          </p>
          <Link
            href="/team/round/1"
            className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-2 transition shadow-lg shadow-cyan-600/30"
          >
            <span>Complete Round 1 Now →</span>
          </Link>
        </div>
      </div>
    );
  }

  const isOpen = settings?.round_2_open !== false;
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
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950/80 border border-cyan-800/60 px-3 py-1 rounded-full font-bold">
              Round 2 • 30% Weight
            </span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
              isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}>
              {isOpen ? '🟢 Open for Submission' : '🔒 Closed'}
            </span>
          </div>
        </div>

        {/* HEADER HERO */}
        <div className="glass-panel p-8 rounded-3xl border border-slate-800 bg-gradient-to-r from-cyan-950/40 via-indigo-950/20 to-slate-900 space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
            <Activity className="w-4 h-4" />
            <span>Midway Progress Review</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Round 2: Implementation Milestone & Checkpoint</h1>
          <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
            Report your team's progress midway through the 24-hour hackathon. Update your completion percentage slider, share what is built, and upload partial chart screenshots.
          </p>
        </div>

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
          
          {/* COMPLETION PERCENTAGE SLIDER */}
          <div className="p-6 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Estimated Completion Percentage *</span>
              </label>
              <span className="text-2xl font-black font-mono text-cyan-300 bg-cyan-950 px-4 py-1 rounded-xl border border-cyan-800/50">
                {completionPercent}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              disabled={!isOpen}
              value={completionPercent}
              onChange={(e) => setCompletionPercent(Number(e.target.value))}
              className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 disabled:opacity-50"
            />

            <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0% (Just Started)</span>
              <span>25% (Data Prepared)</span>
              <span>50% (Model Baseline)</span>
              <span>75% (UI / API Integration)</span>
              <span>100% (Fully Polished)</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>1. What is built & completed so far? *</span>
            </label>
            <p className="text-[11px] text-slate-400">Describe the data processing steps, trained models, endpoints, or UI features created up to this point.</p>
            <textarea
              rows={4}
              required
              disabled={!isOpen}
              placeholder="e.g. Cleaned 500k rows dataset, trained XGBoost baseline (88% F1 score), built Streamlit frontend layout..."
              value={doneSoFar}
              onChange={(e) => setDoneSoFar(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>2. Current Blockers or Technical Hurdles (Optional)</span>
            </label>
            <p className="text-[11px] text-slate-400">Any latency issues, data leakage, model overfitting, or deployment bottlenecks?</p>
            <textarea
              rows={3}
              disabled={!isOpen}
              placeholder="e.g. Memory constraints when computing embeddings for high-dimensional text..."
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 disabled:opacity-50"
            />
          </div>

          {/* SCREENSHOT IMAGE UPLOAD SECTION */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                <ImageIcon className="w-4 h-4 text-purple-400" />
                <span>3. Upload Screenshot Images (Optional, up to 6)</span>
              </label>
              <span className="text-[11px] font-mono text-purple-300 font-bold">
                {photoInputs.length} / 6 Uploaded
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Upload dashboard screenshots, ROC curves, schema diagrams, or UI mockups directly from your device.
            </p>

            {/* DROPZONE / FILE SELECT BUTTON */}
            {photoInputs.length < 6 && (
              <div className="relative border-2 border-dashed border-purple-800/60 hover:border-purple-500 bg-purple-950/20 hover:bg-purple-950/40 rounded-2xl p-6 text-center transition cursor-pointer group">
                <input
                  type="file"
                  multiple
                  accept="image/png, image/jpeg, image/webp, image/gif, image/svg+xml"
                  disabled={!isOpen || uploadingImage}
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex flex-col items-center space-y-2">
                  {uploadingImage ? (
                    <div className="flex items-center space-x-2 text-purple-400 font-semibold text-xs">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span>Uploading screenshot image(s)...</span>
                    </div>
                  ) : (
                    <>
                      <div className="p-3 rounded-full bg-purple-950 text-purple-400 border border-purple-800 group-hover:scale-110 transition">
                        <Upload className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-slate-200">
                        Click or drag images to upload screenshots
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Supports PNG, JPG, WEBP, GIF, SVG (Up to 15MB each)
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* UPLOADED PREVIEW GRID */}
            {photoInputs.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                {photoInputs.map((url, idx) => (
                  <div key={idx} className="relative group aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                    <img src={url} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-between p-3 transition">
                      <span className="text-[10px] font-mono text-purple-300 font-bold truncate max-w-[100px]">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        disabled={!isOpen}
                        className="p-1.5 rounded-lg bg-rose-950/80 text-rose-300 hover:bg-rose-900 border border-rose-800 transition"
                        title="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {photoInputs.length < 6 && (
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleAddManualUrl}
                  disabled={!isOpen}
                  className="text-purple-400 hover:text-purple-300 font-semibold underline text-[11px] transition disabled:opacity-50"
                >
                  + Or add image URL manually
                </button>
              </div>
            )}
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            <span className="text-xs text-slate-400">
              {isSubmitted ? '✅ Round 2 Submitted. You can update progress anytime while Round 2 is open.' : 'Ready to submit Round 2 progress review?'}
            </span>

            <button
              type="submit"
              disabled={submitting || !isOpen}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/30 transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span>Saving Round 2...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isSubmitted ? 'Update Progress' : 'Submit Round 2 Progress'}</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
