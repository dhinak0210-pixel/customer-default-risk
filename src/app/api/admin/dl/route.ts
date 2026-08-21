import { NextResponse } from 'next/server';
import { readDb, writeDb } from '../../../../lib/jsonDb';
import { isDlActive, getModelMetadata, predict_rank_batch } from '../../../../../lib/judge/dl/rankModel.js';

export async function GET() {
  try {
    const db = readDb();
    const settings = db.settings || {};
    const metadata = getModelMetadata();

    const teams = (db.teams || []).filter(t => !t.is_admin);
    const submissions = db.project_submissions || [];

    // Combine team with submission info for batch preview
    const fullSubmissions = teams.map(t => {
      const sub = submissions.find(s => s.team_id === t.id) || {};
      return {
        ...sub,
        team_id: t.id,
        team_name: t.team_name,
        problem_id: t.problem_statement_id,
        final_score: t.final_score,
        submission_status: t.submission_status
      };
    });

    const batchPreview = await predict_rank_batch(fullSubmissions.filter(s => s.description || s.final_score));

    // Stats breakdown
    const evaluatedResults = db.analysis_results || [];
    let dlCount = 0;
    let weightedCount = 0;
    let blendCount = 0;

    evaluatedResults.forEach(ans => {
      const src = ans.agent_scores_json?.score_source;
      if (src === 'dl') dlCount++;
      else if (src === 'blend') blendCount++;
      else weightedCount++;
    });

    return NextResponse.json({
      is_dl_active: isDlActive(),
      enable_dl_scoring: settings.enable_dl_scoring !== false,
      dl_blend_factor: typeof settings.dl_blend_factor === 'number' ? settings.dl_blend_factor : 0.5,
      model_metadata: metadata,
      breakdown: {
        total_teams: teams.length,
        dl_count: dlCount,
        blend_count: blendCount,
        weighted_count: weightedCount
      },
      batch_preview: batchPreview
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch DL status' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = readDb();
    if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };

    if (typeof body.enable_dl_scoring === 'boolean') {
      db.settings.enable_dl_scoring = body.enable_dl_scoring;
    }

    if (typeof body.dl_blend_factor === 'number') {
      db.settings.dl_blend_factor = Math.max(0.0, Math.min(1.0, body.dl_blend_factor));
    }

    writeDb(db);

    return NextResponse.json({
      message: 'DL ranking model settings updated successfully!',
      settings: db.settings,
      is_dl_active: isDlActive()
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update DL settings' }, { status: 500 });
  }
}
