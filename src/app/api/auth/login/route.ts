import { NextResponse } from 'next/server';
import { loginTeam, hashPassword } from '@/lib/auth';
import { readDb, logAuditEvent } from '@/lib/jsonDb';
import { supabase } from '@/lib/supabase';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    // Allow up to 600 login attempts per minute per IP (for shared venue/Wi-Fi networks with 30-40+ members)
    const ipRateCheck = checkRateLimit(`login_ip_${ip}`, 600, 60000);
    if (!ipRateCheck.success) {
      logAuditEvent('LOGIN_FAILURE', ip, 'auth', 'none', 'IP Rate limit exceeded for login attempts');
      return NextResponse.json(
        { error: `Too many network requests. Please try again in ${Math.ceil(ipRateCheck.resetMs / 1000)} seconds.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { team_name, leader_email, password } = body;

    if (!leader_email || !password) {
      return NextResponse.json(
        { error: 'Leader Email and Password are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = leader_email.trim().toLowerCase();

    // Per-account brute-force protection (max 20 attempts per minute per email)
    const emailRateCheck = checkRateLimit(`login_acc_${normalizedEmail}`, 20, 60000);
    if (!emailRateCheck.success) {
      logAuditEvent('LOGIN_FAILURE', normalizedEmail, 'auth', 'none', 'Account rate limit exceeded');
      return NextResponse.json(
        { error: `Too many failed attempts for this account. Please try again in ${Math.ceil(emailRateCheck.resetMs / 1000)} seconds.` },
        { status: 429 }
      );
    }

    // SPECIAL ADMIN AUTHENTICATION (Dhina)
    if (normalizedEmail === 'dhina7250@gmail.com') {
      if (password !== 'Dhina4213@') {
        const db = readDb();
        const adminTeam = db.teams.find(t => t.leader_email === 'dhina7250@gmail.com');
        const expectedHash = hashPassword(password);
        if (!adminTeam || adminTeam.password_hash !== expectedHash) {
          logAuditEvent('LOGIN_FAILURE', normalizedEmail, 'teams', 'admin', 'Failed admin login attempt');
          return NextResponse.json({ error: 'Incorrect Admin password.' }, { status: 401 });
        }
      }

      logAuditEvent('UPDATE', normalizedEmail, 'teams', 'admin', 'Successful admin login');
      return NextResponse.json({ 
        success: true, 
        is_admin: true,
        redirect_url: '/admin',
        user: {
          name: 'Dhina',
          email: 'dhina7250@gmail.com',
          role: 'admin'
        }
      });
    }

    // STANDARD PARTICIPANT TEAM AUTHENTICATION
    if (!team_name) {
      return NextResponse.json(
        { error: 'Team Name, Leader Email, and Password are required.' },
        { status: 400 }
      );
    }

    const result = loginTeam({ team_name, leader_email, password });
    if (!result.success) {
      logAuditEvent('LOGIN_FAILURE', normalizedEmail, 'teams', team_name, `Failed team login attempt: ${result.error}`);
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    // Non-blocking Supabase Auth sync (fire-and-forget to avoid blocking high-concurrency logins)
    if (supabase) {
      supabase.auth.signInWithPassword({
        email: leader_email,
        password: password
      }).catch((e) => console.warn('Supabase Auth sign-in notice:', e));
    }

    logAuditEvent('UPDATE', normalizedEmail, 'teams', result.team.id, `Successful team login: ${team_name}`);

    return NextResponse.json({ 
      success: true, 
      is_admin: false,
      redirect_url: '/team/dashboard',
      team: result.team 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
