'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, ArrowRight, CheckCircle2, Users, Mail, KeyRound, Shield, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  // Step 1 state
  const [step, setStep] = useState<1 | 2>(1);
  const [teamName, setTeamName] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  
  // Step 2 state
  const [password, setPassword] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [isAdminDetected, setIsAdminDetected] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Handle email change & auto-detect Admin
  const handleEmailChange = (val: string) => {
    setLeaderEmail(val);
    if (val.trim().toLowerCase() === 'dhina7250@gmail.com') {
      setIsAdminDetected(true);
      if (!teamName) setTeamName('Dhina (Admin)');
    } else {
      setIsAdminDetected(false);
    }
  };

  // Step 1 Submit: Look up team or admin identity
  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const normalizedEmail = leaderEmail.trim().toLowerCase();

    if (normalizedEmail === 'dhina7250@gmail.com') {
      setIsAdminDetected(true);
      setLeaderName('Dhina');
      setStep(2);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_name: teamName,
          leader_email: leaderEmail
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No team found with that name and leader email.');
      } else {
        setIsAdminDetected(data.is_admin || false);
        setLeaderName(data.team?.leader_name || '');
        setStep(2); // Proceed to Step 2 (Password entry)
      }
    } catch (e: any) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Submit: Authenticate with password
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const normalizedEmail = leaderEmail.trim().toLowerCase();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_name: teamName || 'Dhina',
          leader_email: leaderEmail,
          password
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Incorrect password.');
      } else {
        if (data.is_admin || normalizedEmail === 'dhina7250@gmail.com' || data.redirect_url === '/admin') {
          // Clear any team session to prevent team leader misattribution
          localStorage.removeItem('hackathon_team');
          localStorage.setItem('hackathon_admin', JSON.stringify({
            name: 'Dhina',
            email: 'dhina7250@gmail.com',
            is_admin: true,
            authenticated_at: new Date().toISOString()
          }));
          window.location.href = '/admin';
        } else {
          // Clear any admin session
          localStorage.removeItem('hackathon_admin');
          localStorage.setItem('hackathon_team', JSON.stringify(data.team));
          window.location.href = '/team/dashboard';
        }
      }
    } catch (e: any) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 font-sans">
      <div className="glass-panel p-8 rounded-3xl border border-slate-800 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* HEADER */}
        <div className="text-center space-y-2 relative z-10">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto border transition-colors ${
            isAdminDetected 
              ? 'bg-purple-950/60 border-purple-500/40 text-purple-300' 
              : 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400'
          }`}>
            {isAdminDetected ? <Shield className="w-6 h-6 text-purple-400" /> : <Lock className="w-6 h-6" />}
          </div>

          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {isAdminDetected ? 'Admin Access Sign In' : 'Team Portal Sign In'}
          </h1>
          <p className="text-xs text-slate-400">
            {step === 1 
              ? 'Step 1: Enter your registered Leader Email and Team Name.' 
              : `Step 2: Enter password for ${isAdminDetected ? 'Dhina (Admin)' : (teamName || leaderEmail)}.`}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {step === 1 ? (
          /* STEP 1 FORM */
          <form onSubmit={handleLookupSubmit} className="space-y-4 relative z-10">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center space-x-1">
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span>Leader / Admin Email *</span>
              </label>
              <input
                type="email"
                required
                placeholder="leader@example.com or dhina7250@gmail.com"
                value={leaderEmail}
                onChange={(e) => handleEmailChange(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center space-x-1">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                <span>Team Name {isAdminDetected ? '(Admin Mode)' : '*'}</span>
              </label>
              <input
                type="text"
                required={!isAdminDetected}
                placeholder={isAdminDetected ? 'Dhina (Admin)' : 'e.g. DataKnights AI'}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <span>Checking Credentials...</span>
              ) : (
                <>
                  <span>Continue to Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* STEP 2 FORM: Password */
          <form onSubmit={handlePasswordSubmit} className="space-y-4 relative z-10">
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Identity:</span>
                <span className="font-bold text-white">{isAdminDetected ? 'Dhina (System Administrator)' : leaderName || teamName}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Email:</span>
                <span className="font-mono text-cyan-300">{leaderEmail}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center space-x-1">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Password *</span>
              </label>
              <input
                type="password"
                required
                autoFocus
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 py-3 px-3 rounded-xl text-xs font-bold text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all text-center"
              >
                ← Back
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-2/3 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <span>Signing In...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* FOOTER LINK */}
        <div className="pt-4 border-t border-slate-800/80 text-center text-xs text-slate-400 space-y-2">
          <p>Don't have a registered team yet?</p>
          <Link
            href="/register"
            className="inline-block text-indigo-400 hover:text-indigo-300 font-semibold hover:underline"
          >
            Register Team Leader Account →
          </Link>
        </div>

      </div>
    </div>
  );
}
