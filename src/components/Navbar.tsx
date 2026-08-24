'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Compass, 
  LayoutDashboard, 
  UserCheck, 
  Sparkles, 
  Award, 
  BarChart3, 
  LogOut,
  Home,
  Menu,
  X,
  LogIn,
  Shield
} from 'lucide-react';

export default function Navbar() {
  const [currentTeam, setCurrentTeam] = useState<any>(null);
  const [currentAdmin, setCurrentAdmin] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const teamStored = localStorage.getItem('hackathon_team');
    if (teamStored) {
      try {
        const parsed = JSON.parse(teamStored);
        if (!parsed.is_admin && parsed.leader_email !== 'dhina7250@gmail.com' && parsed.team_name !== 'Dhina') {
          setCurrentTeam(parsed);
        }
      } catch (e) {}
    }

    const adminStored = localStorage.getItem('hackathon_admin');
    if (adminStored) {
      try {
        setCurrentAdmin(JSON.parse(adminStored));
      } catch (e) {}
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('hackathon_team');
    localStorage.removeItem('hackathon_admin');
    setCurrentTeam(null);
    setCurrentAdmin(null);
    window.location.href = '/';
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* LOGO */}
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-400 group-hover:rotate-12 transition-transform" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-white flex items-center space-x-1.5">
                <span>Data Analytics Hackathon</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">70 Teams • Exclusive Problems</span>
            </div>
          </Link>

          {/* TOP NAVIGATION LINKS */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-all flex items-center space-x-1.5"
            >
              <Home className="w-4 h-4 text-indigo-400" />
              <span>Home</span>
            </Link>

            <Link
              href="/problems"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-all flex items-center space-x-1.5"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>Problems</span>
            </Link>

            {currentAdmin ? (
              <>
                <Link
                  href="/admin"
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-purple-300 bg-purple-950/60 border border-purple-800/60 hover:bg-purple-900/80 transition-all flex items-center space-x-1.5"
                >
                  <Shield className="w-4 h-4 text-purple-400" />
                  <span>Admin Console</span>
                </Link>

                <Link
                  href="/admin/problems"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-purple-300 hover:bg-purple-950/40 transition-all flex items-center space-x-1.5"
                >
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>Manage Problems</span>
                </Link>

                <Link
                  href="/admin/teams"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-cyan-300 hover:bg-cyan-950/40 transition-all flex items-center space-x-1.5"
                >
                  <UserCheck className="w-4 h-4 text-cyan-400" />
                  <span>Evaluate Teams</span>
                </Link>
              </>
            ) : currentTeam ? (
              <Link
                href="/team/dashboard"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-300 bg-indigo-950/60 border border-indigo-800/60 hover:bg-indigo-900/80 transition-all flex items-center space-x-1.5"
              >
                <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                <span>Team Dashboard</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-all flex items-center space-x-1.5"
              >
                <LogIn className="w-4 h-4 text-purple-400" />
                <span>Team Sign In</span>
              </Link>
            )}

            <Link
              href="/admin/leaderboard"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-amber-300 hover:bg-amber-950/40 transition-all flex items-center space-x-1.5"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </Link>
          </nav>

          {/* RIGHT ACTION BUTTONS */}
          <div className="hidden md:flex items-center space-x-3">
            {currentAdmin ? (
              <div className="flex items-center space-x-2">
                <Link
                  href="/admin"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-purple-200 bg-purple-900/60 border border-purple-500/50 shadow-md shadow-purple-900/30 transition-all flex items-center space-x-1.5"
                >
                  <Shield className="w-4 h-4 text-purple-300" />
                  <span>Admin: Dhina</span>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Sign Out Admin"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-900 border border-slate-800 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : currentTeam ? (
              <div className="flex items-center space-x-2">
                <Link
                  href="/team/dashboard"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-500/50 shadow-md shadow-indigo-600/20 transition-all flex items-center space-x-1.5"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="max-w-[120px] truncate">{currentTeam.team_name}</span>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Sign Out Team Leader"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-900 border border-slate-800 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-md shadow-indigo-600/25 transition-all flex items-center space-x-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE MENU TOGGLE BUTTON */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* MOBILE DROPDOWN MENU */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-950/95 border-b border-slate-800 px-4 pt-3 pb-6 space-y-3">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-slate-900/60 text-slate-200 text-sm font-semibold"
          >
            <Home className="w-4 h-4 text-indigo-400" />
            <span>Home</span>
          </Link>

          <Link
            href="/problems"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-slate-900/60 text-slate-200 text-sm font-semibold"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>Problems</span>
          </Link>

          {currentAdmin ? (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-purple-950/60 border border-purple-800/50 text-purple-200 text-sm font-bold"
            >
              <Shield className="w-4 h-4 text-purple-400" />
              <span>Admin Console</span>
            </Link>
          ) : currentTeam ? (
            <Link
              href="/team/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-indigo-950/60 text-indigo-200 text-sm font-semibold"
            >
              <LayoutDashboard className="w-4 h-4 text-indigo-400" />
              <span>Team Dashboard</span>
            </Link>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-slate-900/60 text-slate-200 text-sm font-semibold"
            >
              <LogIn className="w-4 h-4 text-purple-400" />
              <span>Sign In</span>
            </Link>
          )}

          <div className="pt-2 border-t border-slate-900 flex flex-col space-y-2">
            {currentAdmin ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full py-3 rounded-xl text-xs font-bold text-rose-400 bg-rose-950/30 border border-rose-800/40 flex items-center justify-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out Admin (Dhina)</span>
              </button>
            ) : currentTeam ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full py-3 rounded-xl text-xs font-bold text-rose-400 bg-rose-950/30 border border-rose-800/40 flex items-center justify-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out ({currentTeam.team_name})</span>
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center space-x-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
