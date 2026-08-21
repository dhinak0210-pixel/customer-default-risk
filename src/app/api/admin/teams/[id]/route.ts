import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const teamId = params.id;
    if (!teamId) {
      return NextResponse.json({ error: 'Team ID is required.' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find((t) => t.id === teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
    }

    const problem = db.problem_statements.find((p) => p.id === team.problem_statement_id) || null;
    const members = (db.team_members || []).filter((m) => m.team_id === teamId);
    const r1Idea = (db.round_1_ideas || []).find((r) => r.team_id === teamId) || null;
    const r2Progress = (db.round_2_progress || []).find((r) => r.team_id === teamId) || null;
    const r3Final = (db.round_3_final || []).find((r) => r.team_id === teamId) || null;
    const roundStatuses = (db.round_status || []).filter((r) => r.team_id === teamId);
    const analysis = (db.analysis_results || []).find((a) => a.team_id === teamId) || null;
    const humanScore = (db.human_scores || []).find((h) => h.team_id === teamId) || null;

    return NextResponse.json({
      success: true,
      artifacts: {
        team: {
          id: team.id,
          team_name: team.team_name,
          leader_name: team.leader_name,
          leader_email: team.leader_email,
          phone: team.phone || team.leader_phone || 'N/A',
          submission_status: team.submission_status,
          final_score: team.final_score,
          rank: team.rank,
          voided: team.voided || false,
          void_reason: team.void_reason || null,
          created_at: team.created_at
        },
        problem_statement: problem ? {
          id: problem.id,
          title: problem.title,
          category: problem.category,
          description: problem.description
        } : null,
        members,
        round_1_idea: r1Idea,
        round_2_progress: r2Progress,
        round_3_final: r3Final,
        round_statuses: roundStatuses,
        analysis,
        human_score: humanScore
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch team artifacts.' }, { status: 500 });
  }
}
