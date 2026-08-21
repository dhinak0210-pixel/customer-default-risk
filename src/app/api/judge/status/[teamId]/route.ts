import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const id = params.teamId;

    if (!id) {
      return NextResponse.json({ error: 'ID parameter is required' }, { status: 400 });
    }

    const db = readDb();
    let team = db.teams.find(t => t.id === id);
    let analysis = db.analysis_results.find(a => a.team_id === id);

    // Fallback: check if id is a run_id
    if (!analysis) {
      analysis = db.analysis_results.find(a => a.run_id === id);
      if (analysis) {
        team = db.teams.find(t => t.id === analysis.team_id);
      }
    }

    if (!team && !analysis) {
      return NextResponse.json({ error: 'Team or Run ID not found' }, { status: 404 });
    }

    const targetTeamId = team ? team.id : (analysis ? analysis.team_id : id);
    const submission = db.project_submissions.find(s => s.team_id === targetTeamId);
    const isEvaluated = Boolean(analysis || (team && team.submission_status === 'evaluated'));

    return NextResponse.json({
      success: true,
      team_id: targetTeamId,
      team_name: team ? team.team_name : 'Unknown Team',
      run_id: analysis?.run_id || null,
      run_status: analysis?.run_status || (isEvaluated ? 'completed' : 'none'),
      submission_status: team ? team.submission_status : 'evaluated',
      is_submitted: Boolean(submission),
      is_evaluated: isEvaluated,
      final_score: team ? team.final_score : analysis?.final_score,
      rank: team ? team.rank : analysis?.rank,
      run_log: analysis?.run_log || [],
      analyzed_at: analysis ? (analysis.analyzed_at || analysis.updated_at) : null,
      status_message: isEvaluated 
        ? `Team evaluated. Score: ${team?.final_score || analysis?.final_score}/100 (Rank #${team?.rank || 'N/A'})`
        : submission
        ? 'Project submitted. Pending AI judging evaluation.'
        : 'Project submission pending.'
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch status' }, { status: 500 });
  }
}
