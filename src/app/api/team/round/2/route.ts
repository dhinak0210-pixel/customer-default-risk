import { NextResponse } from 'next/server';
import { readDb, saveRound2Progress, getRound2Progress, getSettings, isRound1Completed, logAuditEvent } from '@/lib/jsonDb';
import { containsProtectedFields } from '@/lib/security';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const team_id = searchParams.get('team_id');

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const progress = getRound2Progress(team_id);
    const settings = getSettings();
    const roundStatus = (db.round_status || []).find(r => r.team_id === team_id && r.round === 2);
    const round1Completed = isRound1Completed(team_id);

    return NextResponse.json({
      progress,
      roundStatus,
      settings,
      round1Completed
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch Round 2 data' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Mass-assignment defense (Prompt 3 & 4)
    if (containsProtectedFields(body)) {
      return NextResponse.json(
        { error: 'Forbidden: Request payload contains protected parameters.' },
        { status: 403 }
      );
    }

    const { team_id, completion_percent, done_so_far, blockers, partial_photos } = body;

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    if (!isRound1Completed(team_id)) {
      return NextResponse.json({ error: 'Round 1 submission must be completed before you can submit Round 2.' }, { status: 403 });
    }

    const settings = getSettings();
    if (settings.round_2_open === false) {
      return NextResponse.json({ error: 'Round 2 progress submission window is currently closed.' }, { status: 403 });
    }

    const percent = Math.min(100, Math.max(0, Number(completion_percent)));
    if (isNaN(percent)) {
      return NextResponse.json({ error: 'completion_percent must be a number between 0 and 100.' }, { status: 400 });
    }

    if (!done_so_far || done_so_far.trim().length === 0) {
      return NextResponse.json({ error: 'Please describe what has been done so far.' }, { status: 400 });
    }

    const progress = saveRound2Progress(team_id, {
      completion_percent: percent,
      done_so_far: done_so_far.trim(),
      blockers: blockers ? blockers.trim() : '',
      partial_photos: Array.isArray(partial_photos) ? partial_photos : []
    });

    logAuditEvent('INSERT', team.leader_email, 'round_2_progress', progress.id, `Round 2 Progress updated: ${percent}%`);

    return NextResponse.json({
      success: true,
      message: 'Round 2 Progress updated successfully!',
      progress
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to submit Round 2 progress' }, { status: 500 });
  }
}
