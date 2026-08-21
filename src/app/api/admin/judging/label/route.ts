import { NextResponse } from 'next/server';
import { readDb, writeDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';

export async function GET(request: Request) {
  try {
    const db = readDb();
    ensureTeamRoundStatuses(db);

    const { searchParams } = new URL(request.url);
    const judgeEmail = searchParams.get('email') || 'judge.david@hackathon.org';

    const judge = (db.judge_users || []).find(j => j.email === judgeEmail) || db.judge_users?.[0];
    const assignments = (db.judge_assignments || []).filter(a => a.judge_id === judge?.id);

    const assignedTeamIds = assignments.map(a => a.team_id);
    const teams = (db.teams || []).filter(t => assignedTeamIds.includes(t.id));
    const humanScores = db.human_scores || [];
    const submissions = db.project_submissions || [];

    const assignedTeamsList = teams.map(t => {
      const asgn = assignments.find(a => a.team_id === t.id);
      const hScore = humanScores.find(h => h.team_id === t.id);
      const subs = submissions.filter(s => s.team_id === t.id);

      return {
        team_id: t.id,
        team_name: t.team_name,
        leader_email: t.leader_email,
        status: asgn?.status || 'pending',
        human_final: hScore ? hScore.human_final : null,
        r1_human: hScore ? hScore.r1_human : null,
        r2_human: hScore ? hScore.r2_human : null,
        r3_human: hScore ? hScore.r3_human : null,
        submissions_count: subs.length,
        has_demo: subs.some(s => Boolean(s.demo_link)),
        has_github: subs.some(s => Boolean(s.github_url))
      };
    });

    const labeledCount = assignedTeamsList.filter(t => t.status === 'labeled').length;

    return NextResponse.json({
      success: true,
      judge: {
        id: judge?.id,
        name: judge?.name,
        email: judge?.email,
        calibrated: judge?.calibrated || false
      },
      assigned_count: assignedTeamsList.length,
      labeled_count: labeledCount,
      pending_count: assignedTeamsList.length - labeledCount,
      teams: assignedTeamsList
    });
  } catch (error: any) {
    console.error('❌ GET /api/admin/judging/label error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { judge_email = 'judge.david@hackathon.org', team_id, r1_score, r2_score, r3_score, notes } = body;

    const db = readDb();
    ensureTeamRoundStatuses(db);

    const judge = (db.judge_users || []).find(j => j.email === judge_email);
    const humanFinal = Number((0.20 * r1_score + 0.30 * r2_score + 0.50 * r3_score).toFixed(2));

    if (!db.human_scores) db.human_scores = [];
    const existingIndex = db.human_scores.findIndex(h => h.team_id === team_id);

    const scoreObj = {
      id: `hs_${team_id}`,
      team_id,
      human_final: humanFinal,
      r1_human: Number(r1_score),
      r2_human: Number(r2_score),
      r3_human: Number(r3_score),
      is_final: false,
      scored_by: judge ? judge.name : 'Human Judge',
      updated_at: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      db.human_scores[existingIndex] = scoreObj;
    } else {
      db.human_scores.push(scoreObj);
    }

    // Update assignment status to 'labeled'
    if (!db.judge_assignments) db.judge_assignments = [];
    const asgn = db.judge_assignments.find(a => a.team_id === team_id && a.judge_id === judge?.id);
    if (asgn) {
      asgn.status = 'labeled';
      asgn.labeled_at = new Date().toISOString();
    }

    writeDb(db);
    return NextResponse.json({ success: true, human_score: scoreObj });
  } catch (error: any) {
    console.error('❌ POST /api/admin/judging/label error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
