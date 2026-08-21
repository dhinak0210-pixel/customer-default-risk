import { NextRequest, NextResponse } from 'next/server';
import { recalculateRanks } from '../../../../../lib/judge/judge.js';
import { readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { admin_email } = body;

    // Admin Access Authorization Check
    if (admin_email && admin_email !== 'dhina7250@gmail.com' && admin_email !== 'admin@hackathon.com') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const reRankedTeams = recalculateRanks();

    return NextResponse.json({
      success: true,
      message: `Re-calculated ranks for ${reRankedTeams.length} evaluated teams.`,
      leaderboard: reRankedTeams.map(t => ({
        rank: t.rank,
        team_id: t.id,
        team_name: t.team_name,
        final_score: t.final_score
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to re-rank leaderboard' }, { status: 500 });
  }
}
