import { NextResponse } from 'next/server';
import { lookupTeam } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { team_name, leader_email } = body;

    if (!leader_email) {
      return NextResponse.json({ error: 'Leader Email is required.' }, { status: 400 });
    }

    const normalizedEmail = leader_email.trim().toLowerCase();

    // Direct Admin Lookup (Dhina)
    if (normalizedEmail === 'dhina7250@gmail.com') {
      return NextResponse.json({
        success: true,
        is_admin: true,
        team: {
          id: 'admin_root',
          team_name: 'Dhina (Admin)',
          leader_email: 'dhina7250@gmail.com',
          leader_name: 'Dhina',
          is_admin: true
        }
      });
    }

    if (!team_name) {
      return NextResponse.json({ error: 'Team Name is required.' }, { status: 400 });
    }

    const result = lookupTeam({ team_name, leader_email });
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }

    return NextResponse.json({ 
      success: true, 
      is_admin: false,
      team: {
        id: result.team?.id,
        team_name: result.team?.team_name,
        leader_email: result.team?.leader_email,
        leader_name: result.team?.leader_name
      } 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
