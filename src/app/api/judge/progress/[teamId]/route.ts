import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const teamId = params.teamId;

    if (!teamId) {
      return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const analysis = db.analysis_results.find(a => a.team_id === teamId);

    const runStatus = analysis ? (analysis.run_status || (team.submission_status === 'evaluated' ? 'completed' : 'none')) : 'none';
    const runLog = analysis?.run_log || [];
    const currentPhase = analysis?.current_phase || (runStatus === 'completed' ? 'Finalized' : 'Pending');

    const totalAgents = 9;
    const completedAgents = runLog.filter((l: any) => l.status === 'COMPLETED' || l.status === 'FAILED').length;
    const percentComplete = runStatus === 'completed' ? 100 : Math.min(95, Math.round((completedAgents / totalAgents) * 100));

    return NextResponse.json({
      success: true,
      team_id: teamId,
      team_name: team.team_name,
      run_id: analysis?.run_id || null,
      run_status: runStatus,
      current_phase: currentPhase,
      percent_complete: percentComplete,
      completed_agents_count: completedAgents,
      total_agents_count: totalAgents,
      final_score: team.final_score,
      run_log: runLog,
      updated_at: analysis?.updated_at || analysis?.analyzed_at || new Date().toISOString()
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch progress' }, { status: 500 });
  }
}
