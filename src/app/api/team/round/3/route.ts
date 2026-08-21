import { NextResponse } from 'next/server';
import { readDb, saveRound3Final, getRound3Final, getSettings, isRound1Completed, logAuditEvent } from '@/lib/jsonDb';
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

    const finalSubmission = getRound3Final(team_id);
    const settings = getSettings();
    const roundStatus = (db.round_status || []).find(r => r.team_id === team_id && r.round === 3);
    const round1Completed = isRound1Completed(team_id);

    return NextResponse.json({
      finalSubmission,
      roundStatus,
      settings,
      round1Completed
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch Round 3 data' }, { status: 500 });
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

    const { team_id, github_url, final_description, demo_url, deliverables, output_photos } = body;

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    if (!isRound1Completed(team_id)) {
      return NextResponse.json({ error: 'Round 1 submission must be completed before you can submit Round 3.' }, { status: 403 });
    }

    const settings = getSettings();
    if (settings.round_3_open === false) {
      return NextResponse.json({ error: 'Round 3 final submission window is currently closed.' }, { status: 403 });
    }

    if (!final_description || final_description.trim().length === 0) {
      return NextResponse.json({ error: 'Final project description is required.' }, { status: 400 });
    }

    const hasDemo = Boolean(demo_url && demo_url.trim().length > 0);
    const hasGithub = Boolean(github_url && github_url.trim().length > 0);
    const hasDeliverables = Array.isArray(deliverables) && deliverables.length > 0 && deliverables.some(d => d.trim().length > 0);
    const hasPhotos = Array.isArray(output_photos) && output_photos.length > 0 && output_photos.some(p => p.trim().length > 0);

    if (!hasDemo && !hasGithub && !hasDeliverables && !hasPhotos) {
      return NextResponse.json({
        error: 'Please provide at least one submission artifact: a Live Demo URL, a GitHub Repo, Deliverable Links, or Output Screenshots.'
      }, { status: 400 });
    }

    const finalSubmission = saveRound3Final(team_id, {
      github_url: github_url ? github_url.trim() : '',
      final_description: final_description.trim(),
      demo_url: demo_url ? demo_url.trim() : null,
      deliverables: Array.isArray(deliverables) ? deliverables.filter(Boolean) : [],
      output_photos: Array.isArray(output_photos) ? output_photos.filter(Boolean) : []
    });

    logAuditEvent('INSERT', team.leader_email, 'round_3_final', finalSubmission.id, 'Submitted Round 3 Final Deliverables');

    return NextResponse.json({
      success: true,
      message: 'Round 3 Final Output submitted successfully!',
      finalSubmission
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to submit Round 3 final output' }, { status: 500 });
  }
}
