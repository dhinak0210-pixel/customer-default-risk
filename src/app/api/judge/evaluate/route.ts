import { NextRequest, NextResponse } from 'next/server';
import { evaluateTeam } from '../../../../../lib/judge/judge.js';
import { readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { teamId, admin_email } = body;

    if (!teamId) {
      return NextResponse.json({ error: 'teamId parameter is required in request body.' }, { status: 400 });
    }

    // Admin Access Authorization Check
    const db = readDb();
    const adminUser = db.teams.find(t => t.is_admin || t.leader_email === 'dhina7250@gmail.com' || t.leader_email === 'admin@hackathon.com');
    if (admin_email && admin_email !== 'dhina7250@gmail.com' && admin_email !== 'admin@hackathon.com') {
      return NextResponse.json({ error: 'Unauthorized. Admin authorization required to trigger evaluation.' }, { status: 403 });
    }

    console.log(`[API /api/judge/evaluate] Triggered for teamId: ${teamId}`);
    const scorecard = await evaluateTeam(teamId);

    return NextResponse.json({
      success: true,
      message: 'Evaluation pipeline completed successfully.',
      scorecard
    });
  } catch (error: any) {
    console.error('[API /api/judge/evaluate Error]:', error);
    return NextResponse.json({
      error: error.message || 'Internal server error executing team evaluation pipeline.'
    }, { status: 500 });
  }
}
