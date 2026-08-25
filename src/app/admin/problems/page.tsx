'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  PlusCircle, 
  FileText, 
  Trash2, 
  Edit3, 
  Upload, 
  UploadCloud,
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Lock, 
  ExternalLink, 
  ShieldAlert, 
  Layers,
  Sparkles,
  RefreshCw,
  X,
  Database
} from 'lucide-react';

const CATEGORY_PRESETS = [
  'Predictive Modeling',
  'Forecasting',
  'Classification',
  'Clustering',
  'NLP',
  'Recommendation',
  'Time Series',
  'Anomaly Detection',
  'Healthcare Data Analytics',
  'Green Tech & Renewable Energy',
  'Urban Mobility & Spatial Analytics',
  'Cybersecurity Analytics',
  'AgriTech & Climate Analytics'
];

export default function AdminProblemsPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('dhina7250@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [problems, setProblems] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, openCount: 0, takenCount: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Single Add Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORY_PRESETS[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [datasetLink, setDatasetLink] = useState('');
  const [prize, setPrize] = useState('₹35,000 / $420');
  const [singleSubmitting, setSingleSubmitting] = useState(false);
  const [singleSuccess, setSingleSuccess] = useState('');
  const [singleError, setSingleError] = useState('');

  // Bulk Add state
  const [bulkMode, setBulkMode] = useState(false);
  const [rawText, setRawText] = useState('');
  const [parsedItems, setParsedItems] = useState<any[]>([]);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [uploadingProblemFile, setUploadingProblemFile] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkError, setBulkError] = useState('');

  // Edit Modal state
  const [editingProblem, setEditingProblem] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDatasetLink, setEditDatasetLink] = useState('');
  const [editPrize, setEditPrize] = useState('');
  const [editStatus, setEditStatus] = useState<'open' | 'taken'>('open');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    const adminStored = localStorage.getItem('hackathon_admin');
    const teamStored = localStorage.getItem('hackathon_team');
    const stored = adminStored || teamStored;

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (
          parsed.is_admin === true || 
          parsed.email === 'dhina7250@gmail.com' || 
          parsed.leader_email === 'dhina7250@gmail.com' || 
          parsed.leader_email === 'admin@hackathon.com'
        ) {
          setIsAdmin(true);
          fetchProblems();
          return;
        }
      } catch (e) {}
    }
    setLoading(false);
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_name: 'Dhina',
          leader_email: adminEmailInput,
          password: adminPasswordInput
        })
      });

      const data = await res.json();
      const isAdminUser = data.is_admin || data.user?.email === 'dhina7250@gmail.com' || data.team?.is_admin || data.team?.leader_email === 'dhina7250@gmail.com';
      
      if (!res.ok || !isAdminUser) {
        setAuthError(data.error || 'Access Denied: Only authorized Admin users can manage problem statements.');
      } else {
        localStorage.setItem('hackathon_admin', JSON.stringify({
          email: adminEmailInput,
          is_admin: true,
          authenticated_at: new Date().toISOString()
        }));
        setIsAdmin(true);
        fetchProblems();
      }
    } catch (err: any) {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchProblems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/problems');
      const data = await res.json();
      if (data.problems) {
        setProblems(data.problems);
        setStats({
          total: data.total || data.problems.length,
          openCount: data.openCount || data.problems.filter((p: any) => p.status === 'open').length,
          takenCount: data.takenCount || data.problems.filter((p: any) => p.status === 'taken').length
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Handle Single Form Submission
  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSingleError('');
    setSingleSuccess('');

    const finalCategory = category === 'CUSTOM' ? customCategory : category;

    if (!title.trim() || !description.trim() || !finalCategory.trim()) {
      setSingleError('Title, Category, and Description are required.');
      return;
    }

    setSingleSubmitting(true);

    try {
      const res = await fetch('/api/admin/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          title,
          category: finalCategory,
          description,
          dataset_link: datasetLink,
          prize
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setSingleError(data.error || 'Failed to add problem statement.');
      } else {
        setSingleSuccess(`Successfully added "${data.problem.title}"!`);
        setTitle('');
        setDescription('');
        setDatasetLink('');
        fetchProblems();
      }
    } catch (err: any) {
      setSingleError('Network error while adding problem statement.');
    } finally {
      setSingleSubmitting(false);
    }
  };

  // Live Bulk Text Parsing
  const handleRawTextChange = (text: string) => {
    setRawText(text);
    setBulkError('');
    const trimmed = text.trim();
    if (!trimmed) {
      setParsedItems([]);
      return;
    }

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          setParsedItems(parsed);
          return;
        }
      } catch (e) {}
    }

    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const parsed: any[] = [];

    for (const line of lines) {
      const parts = line.split('|').map(p => p.trim());
      if (parts.length >= 3) {
        parsed.push({
          title: parts[0],
          category: parts[1],
          description: parts[2],
          dataset_link: parts[3] || '',
          prize: parts[4] || '₹35,000 / $420'
        });
      } else if (line.length > 10) {
        parsed.push({
          title: line.substring(0, 60),
          category: 'Predictive Modeling',
          description: line,
          dataset_link: '',
          prize: '₹35,000 / $420'
        });
      }
    }

    setParsedItems(parsed);
  };

  // Submit Bulk Add
  const handleBulkSubmit = async () => {
    if (parsedItems.length === 0) {
      setBulkError('Please enter valid pipe-delimited or JSON problem statements.');
      return;
    }

    setBulkSubmitting(true);
    setBulkError('');
    setBulkSuccess('');

    try {
      const res = await fetch('/api/admin/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'bulk',
          problems: parsedItems
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setBulkError(data.error || 'Failed to bulk-import problem statements.');
      } else {
        setBulkSuccess(`Successfully bulk-imported ${data.count} problem statements!`);
        setRawText('');
        setParsedItems([]);
        fetchProblems();
      }
    } catch (err: any) {
      setBulkError('Network error during bulk import.');
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Upload PDF / CSV File for Problem Statements
  const handleProblemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingProblemFile(true);
    setBulkError('');
    setBulkSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/problems/import', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setBulkError(data.error || 'Failed to import problem statements from file.');
      } else {
        setBulkSuccess(`🎉 Successfully imported ${data.count} problem statement(s) from ${file.name}!`);
        setRawText('');
        setParsedItems([]);
        fetchProblems();
      }
    } catch (err: any) {
      setBulkError('Error uploading file: ' + err.message);
    } finally {
      setUploadingProblemFile(false);
      e.target.value = '';
    }
  };

  // Open Edit Modal
  const startEdit = (p: any) => {
    setEditingProblem(p);
    setEditTitle(p.title);
    setEditCategory(p.category);
    setEditDescription(p.description);
    setEditDatasetLink(p.dataset_link || '');
    setEditPrize(p.prize || '₹35,000 / $420');
    setEditStatus(p.status || 'open');
    setEditError('');
  };

  // Submit Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProblem) return;
    setEditSubmitting(true);
    setEditError('');

    try {
      const res = await fetch('/api/admin/problems', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingProblem.id,
          title: editTitle,
          category: editCategory,
          description: editDescription,
          dataset_link: editDatasetLink,
          prize: editPrize,
          status: editStatus
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Failed to update problem statement.');
      } else {
        setEditingProblem(null);
        fetchProblems();
      }
    } catch (err: any) {
      setEditError('Network error while updating problem statement.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Delete Problem Statement
  const handleDelete = async (id: string, titleStr: string) => {
    if (!confirm(`Are you sure you want to delete "${titleStr}"?`)) return;

    try {
      const res = await fetch(`/api/admin/problems?id=${id}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (res.ok && data.success) {
        fetchProblems();
      } else {
        alert(data.error || 'Failed to delete problem statement.');
      }
    } catch (err: any) {
      alert('Error deleting problem statement.');
    }
  };

  // Batch Delete All Problem Statements (Admin Only)
  const handleDeleteAllProblems = async () => {
    if (!confirm('⚠️ CRITICAL WARNING: Are you sure you want to delete ALL problem statements in the system? This action is permanent and cannot be undone.')) return;
    if (prompt('Type "DELETE ALL PROBLEMS" to confirm batch deletion:') !== 'DELETE ALL PROBLEMS') {
      alert('Batch deletion cancelled. Confirmation phrase did not match.');
      return;
    }

    try {
      const res = await fetch('/api/admin/problems?mode=all', {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Successfully deleted all ${data.count} problem statements.`);
        fetchProblems();
      } else {
        alert(data.error || 'Failed to delete all problem statements.');
      }
    } catch (err: any) {
      alert('Error performing batch deletion of problem statements.');
    }
  };

  // Filtered List
  const filteredProblems = problems.filter(p => {
    const matchesSearch = 
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  // Access Denied / Admin Login Screen
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="glass-panel p-8 rounded-3xl border border-rose-500/40 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white">Admin Access Restricted</h1>
            <p className="text-xs text-slate-400">
              Only authorized administrators can access the Problem Statement Management console.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-300 text-xs font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Admin Email *
              </label>
              <input
                type="email"
                required
                placeholder="dhina7250@gmail.com"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Admin Password *
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/30 transition-all"
            >
              {authLoading ? 'Authenticating Admin...' : 'Sign In as Administrator'}
            </button>
          </form>

          <div className="text-center pt-2 text-xs text-slate-500">
            Return to <Link href="/" className="text-indigo-400 font-semibold hover:underline">Home Page</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/80 p-8 rounded-3xl border border-indigo-500/30 backdrop-blur-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold text-indigo-400 bg-indigo-950/60 border border-indigo-800/40 px-3 py-1 rounded-full">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>Problem Statements Management Hub</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Hackathon Challenges & Datasets</h1>
          <p className="text-slate-400 text-sm">
            Add single challenges, bulk-import dataset problems, edit requirements, and manage problem lock states.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setBulkMode(!bulkMode)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 border ${
              bulkMode
                ? 'bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>{bulkMode ? 'Switch to Single Add Form' : 'Bulk-Add Mode'}</span>
          </button>

          {isAdmin && (
            <button
              onClick={handleDeleteAllProblems}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-rose-300 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/60 shadow-lg shadow-rose-950/40 transition-all flex items-center space-x-1.5"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Delete All Problem Statements</span>
            </button>
          )}

          <Link
            href="/admin"
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all"
          >
            Admin Telemetry Console
          </Link>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-medium">Total Problem Statements</span>
          <div className="text-3xl font-black text-white font-mono">{stats.total}</div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-xs text-emerald-400 font-medium">Available (Open for Lock)</span>
          <div className="text-3xl font-black text-emerald-400 font-mono">{stats.openCount}</div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-xs text-indigo-400 font-medium">Locked (Taken by Teams)</span>
          <div className="text-3xl font-black text-indigo-400 font-mono">{stats.takenCount}</div>
        </div>
      </div>

      {/* ADD PROBLEM SECTION */}
      {!bulkMode ? (
        /* SINGLE ADD FORM */
        <div className="glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center space-x-2 text-indigo-400 font-bold text-lg border-b border-slate-800 pb-4">
            <PlusCircle className="w-5 h-5 text-indigo-400" />
            <h2>Add Single Problem Statement</h2>
          </div>

          {singleError && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-medium">
              {singleError}
            </div>
          )}

          {singleSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{singleSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Challenge Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Predictive Customer Churn Analytics Engine"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  {CATEGORY_PRESETS.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="CUSTOM">+ Custom Category...</option>
                </select>

                {category === 'CUSTOM' && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom category..."
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full mt-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Challenge Description & Business Objective *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Describe the problem, input data parameters, target metrics, and expected model outputs..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Dataset Link (Optional URL)
                </label>
                <input
                  type="url"
                  placeholder="https://datasets.hackathon.org/telecom-churn.csv"
                  value={datasetLink}
                  onChange={(e) => setDatasetLink(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Prize / Reward Tag
                </label>
                <input
                  type="text"
                  placeholder="e.g. ₹50,000 / $600"
                  value={prize}
                  onChange={(e) => setPrize(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={singleSubmitting}
              className="py-3 px-6 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center space-x-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{singleSubmitting ? 'Saving Problem Statement...' : 'Add Problem Statement'}</span>
            </button>
          </form>
        </div>
      ) : (
        /* BULK ADD MODE TEXTAREA & PARSER PREVIEW */
        <div className="glass-panel p-8 rounded-3xl border border-purple-500/40 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-2 text-purple-400 font-bold text-lg">
              <Upload className="w-5 h-5 text-purple-400" />
              <h2>Bulk-Add Problem Statements</h2>
            </div>
            <span className="text-xs text-slate-400">
              Format: <code className="bg-slate-900 px-2 py-1 rounded text-purple-300">Title | Category | Description | Dataset Link | Prize</code>
            </span>
          </div>

          {bulkError && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-medium">
              {bulkError}
            </div>
          )}

          {bulkSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{bulkSuccess}</span>
            </div>
          )}

          {/* FILE UPLOAD ZONE (PDF, CSV, TSV, TXT, JSON) */}
          <div className="p-6 rounded-2xl bg-slate-900/90 border-2 border-dashed border-purple-500/40 hover:border-purple-400/80 transition-all text-center space-y-3 relative">
            <div className="w-12 h-12 rounded-2xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center mx-auto text-purple-400">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Upload Problems File (PDF, CSV, TSV, TXT, JSON)</h3>
              <p className="text-xs text-slate-400 mt-1">
                Upload a <span className="text-purple-300 font-semibold">.pdf</span>, <span className="text-cyan-300 font-semibold">.csv</span>, or text file containing problem statements to bulk import.
              </p>
            </div>
            <label className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-purple-400 to-cyan-400 hover:from-purple-300 hover:to-cyan-300 shadow-lg cursor-pointer transition-all">
              <UploadCloud className="w-4 h-4" />
              <span>{uploadingProblemFile ? 'Uploading & Parsing File...' : 'Choose PDF or CSV File'}</span>
              <input
                type="file"
                accept=".pdf,.csv,.tsv,.txt,.json"
                onChange={handleProblemFileUpload}
                disabled={uploadingProblemFile}
                className="hidden"
              />
            </label>
          </div>

          <div className="relative flex items-center justify-center my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
            <span className="relative px-4 bg-slate-950 text-xs font-semibold text-slate-500 uppercase tracking-wider">Or Paste Raw Text Below</span>
          </div>

          <div className="space-y-2">
            <textarea
              rows={6}
              placeholder={`Paste multiple problem statements line by line:\n\nCustomer Churn Predictor | Predictive Modeling | Predict 100k subscriber churn risk | https://data.org/churn.csv | ₹50,000 / $600\nMulti-SKU Demand Forecaster | Time Series | Forecast 5000 SKU daily demand | https://data.org/demand.csv | ₹40,000 / $500\nReal-Time Credit Fraud Detection | Anomaly Detection | Detect fraud within 50ms | https://data.org/fraud.csv | ₹45,000 / $550`}
              value={rawText}
              onChange={(e) => handleRawTextChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          {parsedItems.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
                <span>Live Parser Preview ({parsedItems.length} items ready to import)</span>
                <span className="text-purple-400 font-mono">Parsed {parsedItems.length} problem records</span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                {parsedItems.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white block">{idx + 1}. {item.title}</span>
                      <p className="text-slate-400 text-[11px] truncate max-w-xl">{item.description}</p>
                    </div>
                    <div className="flex items-center space-x-2 text-[10px] shrink-0">
                      <span className="bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-md">{item.category}</span>
                      <span className="bg-slate-800 text-amber-400 px-2 py-0.5 rounded-md font-mono">{item.prize}</span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleBulkSubmit}
                disabled={bulkSubmitting}
                className="py-3.5 px-6 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 shadow-lg shadow-purple-600/30 transition-all flex items-center space-x-2"
              >
                <Upload className="w-4 h-4" />
                <span>{bulkSubmitting ? 'Importing...' : `Bulk Import All ${parsedItems.length} Problems`}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* PROBLEMS LIST & ACTIONS */}
      <div className="glass-panel p-8 rounded-3xl border border-slate-800 space-y-6">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white">All Problem Statements ({filteredProblems.length})</h2>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="Search problems..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-auto bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Categories</option>
              {CATEGORY_PRESETS.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* LIST TABLE / GRID */}
        {loading ? (
          <div className="text-center py-12 text-slate-400 font-medium">
            Loading problem statements...
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-2">
            <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
            <p className="text-sm font-semibold">No problem statements match your search criteria.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProblems.map((p, idx) => (
              <div 
                key={p.id}
                className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-md">
                      {p.category}
                    </span>

                    {p.status === 'open' ? (
                      <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 px-2.5 py-0.5 rounded-md text-[11px] font-semibold">
                        Available (Open)
                      </span>
                    ) : (
                      <span className="bg-purple-950/80 text-purple-300 border border-purple-800/60 px-2.5 py-0.5 rounded-md text-[11px] font-semibold flex items-center space-x-1.5">
                        <Lock className="w-3 h-3 text-purple-400" />
                        <span>Taken by: <strong className="text-white">{p.taken_by_team_name || 'Team Assigned'}</strong> {p.taken_by_leader_email ? `(${p.taken_by_leader_email})` : ''}</span>
                      </span>
                    )}

                    <span className="text-[11px] text-amber-400 font-bold font-mono">
                      {p.prize}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{p.title}</h3>
                  <p className="text-slate-300 text-xs leading-relaxed line-clamp-2">{p.description}</p>

                  {p.dataset_link && (
                    <a
                      href={p.dataset_link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-indigo-400 hover:underline inline-flex items-center space-x-1 font-mono"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{p.dataset_link}</span>
                    </a>
                  )}
                </div>

                {/* EDIT & DELETE ACTIONS */}
                <div className="flex items-center space-x-2 shrink-0 border-t md:border-t-0 border-slate-800 pt-3 md:pt-0">
                  <button
                    onClick={() => startEdit(p)}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    onClick={() => handleDelete(p.id, p.title)}
                    className="px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* EDIT PROBLEM MODAL */}
      {editingProblem && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-indigo-500/40 max-w-2xl w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-indigo-400" />
                <span>Edit Problem Statement</span>
              </h3>
              <button onClick={() => setEditingProblem(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Lock Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="open">Open (Available)</option>
                    <option value="taken">Taken (Locked)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Description *</label>
                <textarea
                  required
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dataset Link URL</label>
                  <input
                    type="url"
                    value={editDatasetLink}
                    onChange={(e) => setEditDatasetLink(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Prize Tag</label>
                  <input
                    type="text"
                    value={editPrize}
                    onChange={(e) => setEditPrize(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProblem(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
