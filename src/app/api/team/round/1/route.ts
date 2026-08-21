import { NextResponse } from 'next/server';
import { readDb, saveRound1Idea, getRound1Idea, getSettings, logAuditEvent } from '@/lib/jsonDb';
import { containsProtectedFields, escapeHtml } from '@/lib/security';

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

    const idea = getRound1Idea(team_id);
    const settings = getSettings();
    const roundStatus = (db.round_status || []).find(r => r.team_id === team_id && r.round === 1);

    return NextResponse.json({
      idea,
      roundStatus,
      settings,
      problemLocked: Boolean(team.problem_statement_id)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch Round 1 data' }, { status: 500 });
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

    const { team_id, title, problem_understanding, approach, plan_24h, pitch_link, attachments } = body;

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    if (!team.problem_statement_id) {
      return NextResponse.json({ error: 'You must lock a problem statement before submitting Round 1.' }, { status: 400 });
    }

    const settings = getSettings();
    if (settings.round_1_open === false) {
      return NextResponse.json({ error: 'Round 1 submission window is currently closed.' }, { status: 403 });
    }

    if (!title || !problem_understanding || !approach) {
      return NextResponse.json({
        error: 'Please fill out all required fields: Title, Problem Understanding, and Approach.'
      }, { status: 400 });
    }

    const idea = saveRound1Idea(team_id, {
      title: title.trim(),
      problem_understanding: problem_understanding.trim(),
      approach: approach.trim(),
      plan_24h: (plan_24h || 'N/A').trim(),
      pitch_link,
      attachments
    });

    logAuditEvent('INSERT', team.leader_email, 'round_1_ideas', idea.id, `Round 1 Idea updated: "${title.trim()}"`);

    return NextResponse.json({
      success: true,
      message: 'Round 1 Idea submitted successfully!',
      idea
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save Round 1 Idea' }, { status: 500 });
  }
}
