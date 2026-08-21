'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ExternalLink, Code, Globe, Sparkles, Award, Image as ImageIcon, Search, CheckCircle2 } from 'lucide-react';

export default function ShowcasePage() {
  const [showcaseItems, setShowcaseItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchShowcase();
  }, []);

  const fetchShowcase = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/teams');
      const data = await res.json();
      if (data.teams) {
        // Filter teams that have submitted projects
        const submitted = data.teams
          .filter((t: any) => t.submission !== null)
          .map((t: any) => ({
            team_id: t.id,
            team_name: t.team_name,
            leader_name: t.leader_name,
            problem: t.problem,
            submission: t.submission,
            analysis: t.analysis,
            rank: t.rank,
            final_score: t.final_score
          }));
        setShowcaseItems(submitted);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = showcaseItems.filter(item =>
    (item.team_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.submission?.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.problem?.category || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* SHOWCASE BANNER */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-2 text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
          <Sparkles className="w-4 h-4" />
          <span>Hackathon Innovation Gallery</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-white">Project Showcase</h1>
        <p className="text-slate-400 text-sm">
          Explore data-analytics dashboards, ML models, and visual insights delivered by hackathon teams.
        </p>
      </div>

      {/* SEARCH */}
      <div className="max-w-md mx-auto relative">
        <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by team, project title, or analytics domain..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
      </div>

      {/* SHOWCASE GRID */}
      {loading ? (
        <div className="text-center py-20 text-slate-400 font-medium">Loading project showcase gallery...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400 font-medium bg-slate-900/40 rounded-3xl border border-slate-800">
          No projects submitted yet. Check back as teams upload their live demo solutions!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((item) => (
            <div key={item.team_id} className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-800 flex flex-col justify-between space-y-6">
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-3 py-1 rounded-md">
                    {item.problem ? item.problem.category : 'Data Analytics'}
                  </span>
                  {item.final_score > 0 && (
                    <span className="gradient-text-accent font-mono font-extrabold text-sm">
                      Score: {item.final_score} / 100
                    </span>
                  )}
                </div>

                <h3 className="text-2xl font-bold text-white">{item.submission.title}</h3>
                
                <p className="text-slate-300 text-xs leading-relaxed line-clamp-3">
                  {item.submission.description}
                </p>

                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Problem Solved:</span>
                  <span className="text-slate-200 font-medium">{item.problem ? item.problem.title : 'Data Challenge'}</span>
                </div>

                {/* Sample Chart Image Preview */}
                {item.submission.photos && item.submission.photos.length > 0 && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 max-h-48">
                    <img src={item.submission.photos[0]} alt="Project Chart Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* FOOTER ACTION BUTTONS */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">{item.team_name}</span>
                  <span className="text-[10px] text-slate-400">Leader: {item.leader_name}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <a
                    href={item.submission.demo_link}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-semibold rounded-xl text-xs flex items-center space-x-1"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Live Demo</span>
                  </a>

                  <Link
                    href={`/certificate/${item.team_id}`}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs flex items-center space-x-1"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>Certificate</span>
                  </Link>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
