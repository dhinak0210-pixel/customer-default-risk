'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Rocket, CheckCircle2, AlertTriangle, Send, Sparkles, Globe, GitBranch, FileCode, Image as ImageIcon, HelpCircle, ShieldCheck, Lock, Upload, Trash2, Plus, Loader2 } from 'lucide-react';

export default function Round3Page() {
  const [team, setTeam] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [roundStatus, setRoundStatus] = useState<any>(null);
  const [round1Completed, setRound1Completed] = useState<boolean | null>(null);

  // Form fields
  const [finalDescription, setFinalDescription] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [deliverableInputs, setDeliverableInputs] = useState<string[]>(['']);
  const [photoInputs, setPhotoInputs] = useState<string[]>(['']);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      const res = await fetch(`/api/team/round/3?team_id=${teamId}`);
      const data = await res.json();

      if (data.settings) setSettings(data.settings);
      if (data.roundStatus) setRoundStatus(data.roundStatus);
      if (data.round1Completed !== undefined) setRound1Completed(data.round1Completed);

      if (data.finalSubmission) {
        setFinalDescription(data.finalSubmission.final_description || '');
        setDemoUrl(data.finalSubmission.demo_url || '');
        setGithubUrl(data.finalSubmission.github_url || '');
        if (Array.isArray(data.finalSubmission.deliverables) && data.finalSubmission.deliverables.length > 0) {
          setDeliverableInputs(data.finalSubmission.deliverables);
        }
        if (Array.isArray(data.finalSubmission.output_photos) && data.finalSubmission.output_photos.length > 0) {
          setPhotoInputs(data.finalSubmission.output_photos);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDeliverable = () => {
    if (deliverableInputs.length < 5) {
      setDeliverableInputs([...deliverableInputs, '']);
    }
  };

  const handleDeliverableChange = (idx: number, val: string) => {
    const updated = [...deliverableInputs];
    updated[idx] = val;
    setDeliverableInputs(updated);
  };

  const handleAddPhoto = () => {
    if (photoInputs.length < 6) {
      setPhotoInputs([...photoInputs, '']);
    }
  };

  const handlePhotoChange = (idx: number, val: string) => {
    const updated = [...photoInputs];
    updated[idx] = val;
    setPhotoInputs(updated);
  };

  const handleRemovePhoto = (idx: number) => {
    const updated = photoInputs.filter((_, i) => i !== idx);
    setPhotoInputs(updated.length === 0 ? [''] : updated);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    setMessage(null);

    const newPhotoUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('file', file);
      if (team?.id) formData.append('team_id', team.id);

      try {
        const res = await fetch('/api/team/upload-image', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (res.ok && data.url) {
          newPhotoUrls.push(data.url);
        } else {
          setMessage({ type: 'error', text: data.error || 'Failed to upload image screenshot.' });
        }
      } catch (err: any) {
        console.error('File upload error:', err);
        setMessage({ type: 'error', text: 'Error uploading image file.' });
      }
    }

    if (newPhotoUrls.length > 0) {
      const existingClean = photoInputs.filter(p => p.trim().length > 0);
      const combined = [...existingClean, ...newPhotoUrls].slice(0, 6);
      setPhotoInputs(combined);
      setMessage({ type: 'success', text: `Successfully uploaded ${newPhotoUrls.length} chart screenshot(s)!` });
    }

    setUploadingImage(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    setSubmitting(true);
    setMessage(null);

    const validDeliverables = deliverableInputs.map(d => d.trim()).filter(Boolean);
    const validPhotos = photoInputs.map(p => p.trim()).filter(Boolean);

    try {
      const res = await fetch('/api/team/round/3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: team.id,
          final_description: finalDescription,
          demo_url: demoUrl,
          github_url: githubUrl,
          deliverables: validDeliverables,
          output_photos: validPhotos
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Round 3 final submission.');
      }

      setMessage({ type: 'success', text: 'Round 3 Final Output submitted successfully!' });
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
        <div className="flex items-center space-x-3 text-purple-400">
          <Sparkles className="w-6 h-6 animate-spin" />
          <span className="font-semibold text-slate-300">Loading Round 3 Final Console...</span>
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
            You cannot move to Round 3 until Round 1 is completed. Please complete and submit your Round 1 Idea Proposal & Presentation Deck first.
          </p>
          <Link
            href="/team/round/1"
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-2 transition shadow-lg shadow-purple-600/30"
          >
            <span>Complete Round 1 Now →</span>
          </Link>
        </div>
      </div>
    );
  }

  const isOpen = settings?.round_3_open !== false;
  const isSubmitted = roundStatus?.status === 'submitted' || roundStatus?.status === 'scored';
  const validPhotosCount = photoInputs.filter(p => p.trim().length > 0).length;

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
            <span className="text-xs font-mono text-purple-400 bg-purple-950/80 border border-purple-800/60 px-3 py-1 rounded-full font-bold">
              Round 3 • 50% Weight
            </span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
              isOpen ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}>
              {isOpen ? '🟢 Open for Submission' : '🔒 Closed'}
            </span>
          </div>
        </div>

        {/* HEADER HERO */}
        <div className="glass-panel p-8 rounded-3xl border border-slate-800 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900 space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-3 py-1 rounded-full">
            <Rocket className="w-4 h-4" />
            <span>Final Deliverables & Demo Phase</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Round 3: Final Code, Deliverables & Live Demo</h1>
          <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
            Submit your completed repository, notebook deliverables, and output chart screenshots. Live demo URL is optional but awards bonus evaluation points!
          </p>
        </div>

        {/* OPTIONAL LIVE DEMO & DEPLOY HELP BANNER */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/70 via-purple-950/50 to-slate-900 border border-indigo-500/40 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-amber-400 bg-amber-950/80 border border-amber-800 px-2.5 py-0.5 rounded-full uppercase">
                💡 Optional Demo Bonus (+10 Points)
              </span>
              <h3 className="text-base font-bold text-white">Live Web Application URL is Optional</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                If your team deployed a Streamlit, Gradio, HuggingFace Space, or Web App, enter the live URL below. Our automated Playwright Browser AI Agent will perform a live UX audit. If you do not have a live URL, submitting your GitHub repo and screenshots is 100% sufficient for full evaluation!
              </p>
            </div>
            <Link
              href="/team/deploy-help"
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1.5 shrink-0 shadow-md"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Deploy Help Guide →</span>
            </Link>
          </div>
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
          
          {/* REQUIRED FINAL DESCRIPTION */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <span>Executive Overview & Key Insights *</span>
            </label>
            <p className="text-[11px] text-slate-400">Summarize your final analytical findings, key metric gains, and business recommendations.</p>
            <textarea
              rows={5}
              required
              disabled={!isOpen}
              placeholder="Detail your final model accuracy, key anomaly discoveries, architectural highlights, and impact..."
              value={finalDescription}
              onChange={(e) => setFinalDescription(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
          </div>

          {/* MODE A: LIVE APP URL (OPTIONAL BONUS) */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-indigo-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>Mode A: Live Demo URL (Optional Bonus)</span>
              </label>
              <span className="text-[10px] font-bold text-amber-300 bg-amber-950/80 border border-amber-800 px-2 py-0.5 rounded-full">
                Playwright Vision Audit
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Streamlit Share, Hugging Face Space, Vercel, Railway, or Kaggle interactive app.</p>
            <input
              type="url"
              disabled={!isOpen}
              placeholder="https://my-data-app.streamlit.app or https://huggingface.co/spaces/..."
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
            />
          </div>

          {/* MODE B: PUBLIC GITHUB REPO */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <GitBranch className="w-4 h-4 text-white" />
              <span>Mode B: Public GitHub Repository URL</span>
            </label>
            <p className="text-[11px] text-slate-400">Link to your team's code repository with clean README and reproducibility steps.</p>
            <input
              type="url"
              disabled={!isOpen}
              placeholder="https://github.com/teamname/data-analytics-2026"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 disabled:opacity-50"
            />
          </div>

          {/* MODE C: DELIVERABLES */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <FileCode className="w-4 h-4 text-emerald-400" />
              <span>Mode C: Notebook / PDF / Report Links (Optional)</span>
            </label>
            <p className="text-[11px] text-slate-400">Add Google Colab, Kaggle Notebook, or Google Drive PDF links.</p>

            <div className="space-y-2">
              {deliverableInputs.map((delivUrl, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <span className="text-xs font-mono text-slate-500 w-6">#{idx + 1}</span>
                  <input
                    type="url"
                    disabled={!isOpen}
                    placeholder="https://colab.research.google.com/drive/... or PDF link"
                    value={delivUrl}
                    onChange={(e) => handleDeliverableChange(idx, e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                  />
                </div>
              ))}
            </div>

            {deliverableInputs.length < 5 && (
              <button
                type="button"
                onClick={handleAddDeliverable}
                disabled={!isOpen}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition inline-block pt-1 disabled:opacity-50"
              >
                + Add another deliverable link
              </button>
            )}
          </div>

          {/* MODE C: OUTPUT PHOTOS & CHARTS WITH UPLOAD BUTTON */}
          <div className="p-6 bg-slate-900/60 rounded-2xl border border-amber-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center space-x-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                <span>Mode C: Output Visualizations & Chart Screenshots (Optional, up to 6)</span>
              </label>
              <span className="text-xs font-mono text-amber-400 bg-amber-950/80 border border-amber-800 px-3 py-0.5 rounded-full font-bold">
                {validPhotosCount} / 6 Uploaded
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Upload screenshot image files directly (PNG, JPG, WEBP) or paste image URLs of dashboards, confusion matrices, or feature importance plots.</p>

            {/* DIRECT FILE UPLOADER BUTTON */}
            <div className="flex items-center space-x-3">
              <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/svg+xml"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={!isOpen || uploadingImage || validPhotosCount >= 6}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold text-xs flex items-center space-x-2 shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading Screenshot...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Chart Image Files from Computer</span>
                  </>
                )}
              </button>
              <span className="text-[11px] text-slate-400">Max 15MB per file</span>
            </div>

            {/* PREVIEW GRID OF UPLOADED SCREENSHOTS */}
            {validPhotosCount > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {photoInputs.filter(p => p.trim().length > 0).map((url, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-amber-500/40 bg-slate-950">
                    <img src={url} alt={`Chart Screenshot ${idx + 1}`} className="w-full h-28 object-cover group-hover:scale-105 transition duration-300" />
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center p-2">
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1 shadow-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <span className="absolute bottom-1 left-1 text-[9px] font-mono font-bold bg-slate-950/80 text-amber-300 px-1.5 py-0.5 rounded">
                      Chart #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* INPUT URL BOXES */}
            <div className="space-y-2 pt-2">
              {photoInputs.map((photoUrl, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <span className="text-xs font-mono text-slate-500 w-6">#{idx + 1}</span>
                  <input
                    type="text"
                    disabled={!isOpen}
                    placeholder="Upload image above or paste URL (https://imgur.com/dashboard.png)"
                    value={photoUrl}
                    onChange={(e) => handlePhotoChange(idx, e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 disabled:opacity-50 font-mono"
                  />
                  {photoInputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      disabled={!isOpen}
                      className="p-2 text-rose-400 hover:bg-rose-950/50 rounded-lg transition disabled:opacity-50"
                      title="Remove slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {photoInputs.length < 6 && (
              <button
                type="button"
                onClick={handleAddPhoto}
                disabled={!isOpen}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition inline-flex items-center space-x-1 pt-1 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add another image URL slot</span>
              </button>
            )}
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            <span className="text-xs text-slate-400">
              {isSubmitted ? '✅ Round 3 Final Output Submitted! Update anytime before deadline.' : 'Ready to finalize your hackathon submission?'}
            </span>

            <button
              type="submit"
              disabled={submitting || !isOpen}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span>Saving Round 3 Final...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isSubmitted ? 'Update Round 3 Final Output' : 'Submit Round 3 Final Output'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
