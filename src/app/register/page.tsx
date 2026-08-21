'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ShieldAlert, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-panel p-8 rounded-3xl border border-slate-800 text-center space-y-6 shadow-2xl">
          
          <div className="w-16 h-16 rounded-2xl bg-amber-950/80 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-amber-950 border border-amber-800 text-amber-300 text-xs font-bold uppercase tracking-wider">
              Admin Provisioned Only
            </span>
            <h1 className="text-2xl font-bold text-white">Public Registration Closed</h1>
            <p className="text-slate-300 text-xs leading-relaxed">
              Self-registration is disabled. Team accounts and login credentials are created exclusively by the Hackathon Admin committee.
            </p>
          </div>

          <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl text-left space-y-2 text-xs">
            <h3 className="font-bold text-slate-200">How to get access:</h3>
            <ul className="space-y-1.5 text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Contact your Hackathon Organizer for your team credentials.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Log in using your assigned Team Name / Email and Password.</span>
              </li>
            </ul>
          </div>

          <div className="pt-2">
            <Link
              href="/login"
              className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-slate-950 bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center space-x-2"
            >
              <span>Go to Team Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </main>
    </div>
  );
}
