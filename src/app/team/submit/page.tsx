'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Code2, 
  Globe, 
  Lock, 
  ShieldAlert, 
  Sparkles, 
  Image as ImageIcon,
  Trash2,
  Edit3,
  Compass,
  ArrowRight,
  Eye,
  Check,
  Info
} from 'lucide-react';

interface Submission {
  id?: string;
  team_id: string;
  title: string;
  description: string;
  demo_link: string;
  github_url: string;
  photos: string[];
  submitted_at?: string;
}

export default function ProjectSubmissionPage() {
  const [currentTeam, setCurrentTeam] = useState<any>(null);
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [existingSubmission, setExistingSubmission] = useState<Submission | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [demoLink, setDemoLink] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('hackathon_team');
    if (!stored) {
      window.location.href = '/login';
      return;
    }

    try {
      const parsed = JSON.parse(stored);
      setCurrentTeam(parsed);
      fetchTeamAndSubmission(parsed.id);
    } catch (e) {
      window.location.href = '/login';
    }
  }, []);

  const fetchTeamAndSubmission = async (teamId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/team?team_id=${teamId}`);
      const data = await res.json();
      
      if (data.team) {
        setCurrentTeam(data.team);
        setProblem(data.problem);
      }

      const subRes = await fetch(`/api/submissions?team_id=${teamId}`);
      const subData = await subRes.json();
      
      if (subData.submission) {
        setExistingSubmission(subData.submission);
        setIsSubmitted(true);
        // Pre-fill form
        setTitle(subData.submission.title || '');
        setDescription(subData.submission.description || '');
        setDemoLink(subData.submission.demo_link || '');
        setGithubUrl(subData.submission.github_url || '');
        setPhotos(subData.submission.photos || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Image Upload Handler (reads images as base64 data URLs)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (photos.length + files.length > 6) {
      alert('Maximum 6 project screenshots / photos allowed.');
      return;
    }

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        alert('File must be an image (PNG, JPG, WEBP).');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setPhotos(prev => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam) return;

    setErrorMsg('');
    setSuccessMsg('');

    // Client-side validation
    if (!title.trim()) {
      setErrorMsg('Project title is required.');
      return;
    }

    if (description.trim().length < 200) {
      setErrorMsg(`Project description must be at least 200 characters (currently ${description.trim().length} chars).`);
      return;
    }

    const demoLower = demoLink.trim().toLowerCase();
    if (!demoLower.startsWith('http://') && !demoLower.startsWith('https://')) {
      setErrorMsg('Live Demo Link must be a valid public URL starting with http:// or https://');
      return;
    }

    if (demoLower.includes('localhost') || demoLower.includes('127.0.0.1')) {
      setErrorMsg('Live Demo Link cannot be a localhost address. It must be publicly accessible on the web for AI agent evaluation.');
      return;
    }

    if (!githubUrl.trim().toLowerCase().startsWith('https://github.com/')) {
      setErrorMsg('GitHub Repository Link must start with https://github.com/');
      return;
    }

    if (photos.length < 1) {
      setErrorMsg('Please upload at least 1 project screenshot / photo.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_id: currentTeam.id,
          team_name: currentTeam.team_name,
          title,
          description,
          demo_link: demoLink,
          github_url: githubUrl,
          photos
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to submit project.');
      } else {
        setSuccessMsg('Project submitted successfully! Your submission is now recorded for AI judging.');
        setIsSubmitted(true);
        setIsEditing(false);
        setExistingSubmission(data.submission);

        // Update local team state
        const updatedTeam = { ...currentTeam, submission_status: 'submitted' };
        localStorage.setItem('hackathon_team', JSON.stringify(updatedTeam));
        setCurrentTeam(updatedTeam);
      }
    } catch (err: any) {
      setErrorMsg('Network error while submitting project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 font-medium">
        Loading Project Submission Portal...
      </div>
    );
  }

  if (!currentTeam) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="p-4 bg-rose-950/40 border border-rose-500/30 rounded-2xl text-rose-300 text-sm">
          Access Restricted: Only logged-in Team Leaders can submit project code & demos.
        </div>
        <Link href="/login" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl inline-block">
          Go to Team Login
        </Link>
      </div>
    );
  }

  // 1. PRE-REQUISITE CHECK: Must have selected a problem statement
  if (!currentTeam.problem_statement_id && !problem) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-amber-500/40 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-amber-950/60 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-white">Problem Statement Selection Required</h1>
            <p className="text-slate-300 text-sm max-w-lg mx-auto">
              Your team (<strong className="text-white">{currentTeam.team_name}</strong>) must lock an exclusive problem statement before submitting your project.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/team/problems"
              className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/30 transition-all"
            >
              <Compass className="w-4 h-4" />
              <span>Browse & Lock Problem Statement</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/80 p-8 rounded-3xl border border-slate-800 backdrop-blur-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
            <UploadCloud className="w-4 h-4 text-cyan-400" />
            <span>Final Project Submission Portal</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Project Submission</h1>
          <p className="text-slate-400 text-sm">
            Team: <span className="text-white font-semibold">{currentTeam.team_name}</span> • Problem: <span className="text-cyan-300 font-semibold">{problem?.title || 'Selected Challenge'}</span>
          </p>
        </div>

        {isSubmitted && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="px-5 py-3 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 border border-purple-500/50 shadow-lg shadow-purple-600/30 transition-all flex items-center space-x-2 shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Project Submission</span>
          </button>
        )}
      </div>

      {/* SUPPORTED PLATFORMS & JUDGING GUIDELINES BANNER */}
      <div className="p-6 rounded-2xl bg-cyan-950/30 border border-cyan-500/40 text-cyan-200 text-xs space-y-3">
        <div className="flex items-center space-x-2 text-cyan-300 font-bold text-sm">
          <Globe className="w-5 h-5 text-cyan-400 shrink-0" />
          <span>Supported Live Demo Platforms & Link Guidelines</span>
        </div>
        <p className="text-slate-300 text-xs leading-relaxed">
          The automated AI judging system will open your live URL in a headless browser to test interactive features. All public web URLs starting with <code className="bg-cyan-950 px-1.5 py-0.5 rounded text-cyan-300 font-mono">http://</code> or <code className="bg-cyan-950 px-1.5 py-0.5 rounded text-cyan-300 font-mono">https://</code> are supported.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Vercel (*.vercel.app)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Render (*.onrender.com)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Hugging Face (*.hf.space)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Netlify (*.netlify.app)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Streamlit (*.streamlit.app)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-700/50 text-[11px] text-cyan-300 font-mono flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" /> GitHub Pages / Replit
          </span>
        </div>
        <p className="text-[11px] text-amber-300/90 font-medium">
          ⚠️ Note: <code className="bg-amber-950/80 px-1 rounded text-amber-200">localhost</code> or private local network IP addresses cannot be accessed by AI judges.
        </p>
      </div>

      {/* READ-ONLY VIEW (IF SUBMITTED & NOT EDITING) */}
      {isSubmitted && !isEditing ? (
        <div className="glass-panel p-8 rounded-3xl border border-emerald-500/40 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xl">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              <h2>Project Submitted & Locked for Evaluation</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              Submitted: {new Date(existingSubmission?.submitted_at || Date.now()).toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div>
                <span className="text-xs uppercase text-slate-400 font-semibold block">Project Title</span>
                <h3 className="text-2xl font-extrabold text-white">{existingSubmission?.title}</h3>
              </div>

              <div>
                <span className="text-xs uppercase text-slate-400 font-semibold block mb-1">Project Description & Architecture</span>
                <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line bg-slate-900/80 p-5 rounded-2xl border border-slate-800">
                  {existingSubmission?.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a
                  href={existingSubmission?.demo_link}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl text-cyan-300 text-xs font-mono flex items-center space-x-2 transition-colors"
                >
                  <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Live Demo Link</span>
                    <span>{existingSubmission?.demo_link}</span>
                  </div>
                </a>

                <a
                  href={existingSubmission?.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl text-purple-300 text-xs font-mono flex items-center space-x-2 transition-colors"
                >
                  <Code2 className="w-4 h-4 text-purple-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">GitHub Repository</span>
                    <span>{existingSubmission?.github_url}</span>
                  </div>
                </a>
              </div>
            </div>

            {/* SCREENSHOTS GALLERY */}
            <div className="space-y-3">
              <span className="text-xs uppercase text-slate-400 font-semibold block">Uploaded Screenshots ({existingSubmission?.photos?.length || 0})</span>
              <div className="grid grid-cols-2 gap-2">
                {existingSubmission?.photos?.map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt={`Screenshot ${idx + 1}`}
                    className="w-full h-24 object-cover rounded-xl border border-slate-800 hover:scale-105 transition-transform"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* EDIT / NEW SUBMISSION FORM & LIVE PREVIEW */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* FORM PANEL (2 COLS) */}
          <div className="lg:col-span-2 glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                <UploadCloud className="w-5 h-5 text-indigo-400" />
                <span>{isSubmitted ? 'Edit Project Details' : 'Submit Project Code & Demo'}</span>
              </h2>
              <span className="text-xs text-slate-400">All fields required</span>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-300 text-xs font-medium flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-medium flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Project Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NeuralChurn: Real-Time Customer Churn Analytics Platform"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Project Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Project Description & Architecture * (Min 200 chars)
                  </label>
                  <span className={`text-xs font-mono ${description.trim().length >= 200 ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                    {description.trim().length} / 200 chars
                  </span>
                </div>
                <textarea
                  required
                  rows={6}
                  placeholder="Explain what you built, your machine learning / analytical approach, data pipelines, technology stack, model evaluation metrics, and key business insights gained..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                />
              </div>

              {/* Links Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                    Live Demo Link * (Public Web URL)
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://my-hackathon-demo.vercel.app"
                    value={demoLink}
                    onChange={(e) => setDemoLink(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Must start with http:// or https:// (No localhost)</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                    GitHub Repository Link * (Public Repo)
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://github.com/team-name/churn-analytics"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Must start with https://github.com/</span>
                </div>
              </div>

              {/* Screenshots Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Sample Screenshots / Photos * (Min 1, Max 6)
                </label>
                
                <div className="flex items-center space-x-3 mb-3">
                  <label className="cursor-pointer px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-indigo-300 inline-flex items-center space-x-2 transition-colors">
                    <ImageIcon className="w-4 h-4 text-indigo-400" />
                    <span>Upload Screenshots</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-slate-400 font-mono">{photos.length} / 6 uploaded</span>
                </div>

                {/* Thumbnails Grid */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {photos.map((photo, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={photo}
                          alt={`Screenshot ${idx + 1}`}
                          className="w-full h-20 object-cover rounded-xl border border-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1 right-1 p-1 bg-rose-950/80 text-rose-300 rounded-md opacity-90 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-800">
                {isSubmitted && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-5 py-3 rounded-xl text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800"
                  >
                    Cancel Editing
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2"
                >
                  <UploadCloud className="w-4.5 h-4.5" />
                  <span>{submitting ? 'Submitting Project...' : isSubmitted ? 'Update Submission' : 'Submit Project Now'}</span>
                </button>
              </div>

            </form>
          </div>

          {/* LIVE PREVIEW SIDEBAR (1 COL) */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center space-x-2 text-indigo-400 font-bold text-sm border-b border-slate-800 pb-3">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Live Submission Card Preview</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <span className="text-[10px] text-cyan-300 bg-cyan-950 border border-cyan-800 px-2 py-0.5 rounded-md font-mono">
                {problem?.category || 'Analytics Challenge'}
              </span>

              <h4 className="font-bold text-white text-sm leading-snug">
                {title || 'Your Project Title Will Appear Here'}
              </h4>

              <p className="text-slate-400 text-xs line-clamp-4 leading-relaxed">
                {description || 'Your project description and analytical approach summary will be rendered here for judges.'}
              </p>

              <div className="pt-2 border-t border-slate-800 space-y-1.5 text-[11px] font-mono">
                <div className="text-cyan-300 truncate">
                  Demo: {demoLink || 'https://demo.app'}
                </div>
                <div className="text-purple-300 truncate">
                  GitHub: {githubUrl || 'https://github.com/...'}
                </div>
              </div>

              {photos.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] text-slate-400 block mb-1 font-mono">{photos.length} Screenshots Attached</span>
                  <img src={photos[0]} alt="Main Preview" className="w-full h-28 object-cover rounded-xl border border-slate-800" />
                </div>
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
