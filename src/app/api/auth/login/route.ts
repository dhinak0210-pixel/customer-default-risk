import { NextResponse } from 'next/server';
import { loginTeam, hashPassword } from '@/lib/auth';
import { readDb, logAuditEvent } from '@/lib/jsonDb';
import { supabase } from '@/lib/supabase';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(`login_${ip}`, 10, 60000); // 10 attempts per minute per IP
    if (!rateCheck.success) {
      logAuditEvent('LOGIN_FAILURE', ip, 'auth', 'none', 'Rate limit exceeded for login attempts');
      return NextResponse.json(
        { error: `Too many login attempts. Please try again in ${Math.ceil(rateCheck.resetMs / 1000)} seconds.` },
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

    // Optional Supabase Auth sign-in
    if (supabase) {
      try {
        await supabase.auth.signInWithPassword({
          email: leader_email,
          password: password
        });
      } catch (e) {
        console.warn('Supabase Auth sign-in notice:', e);
      }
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
