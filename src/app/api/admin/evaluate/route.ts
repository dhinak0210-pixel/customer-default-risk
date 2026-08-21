import { NextResponse } from 'next/server';
import { 
  readDb, 
  writeDb, 
  getRoundStatuses, 
  updateRoundStatus, 
  getRound1Idea, 
  getRound2Progress, 
  getRound3Final, 
  getProjectSubmission,
  recalculateLeaderboardRanks
} from '@/lib/jsonDb';
import { runEvaluation } from '../../../../../lib/judge/orchestrator.js';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const team_id = searchParams.get('team_id');
    
    if (!team_id) {
      return NextResponse.json({ error: 'team_id query parameter required' }, { status: 400 });
    }

    const db = readDb();
    const analysis = (db.analysis_results || []).find(a => a.team_id === team_id);
    const team = (db.teams || []).find(t => t.id === team_id);

    if (!analysis) {
      return NextResponse.json({
        team_id,
        team_name: team?.team_name || 'Team',
        run_status: 'idle',
        current_phase: 'Not Started',
        run_log: []
      });
    }

    return NextResponse.json({
      team_id,
      team_name: team?.team_name || 'Team',
      run_status: analysis.run_status || 'completed',
      current_phase: analysis.current_phase || 'Completed',
      run_log: analysis.run_log || [],
      final_score: analysis.final_score,
      updated_at: analysis.updated_at || analysis.analyzed_at
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { team_id, evaluate_all } = body;

    const db = readDb();

    if (team_id) {
      const team = db.teams.find(t => t.id === team_id);
      if (!team) {
        return NextResponse.json({ error: 'Team not found' }, { status: 404 });
      }

      // Run 6-Phase Multi-Agent DAG evaluation pipeline
      const result = await runEvaluation(team_id, { runId: `eval_${Date.now()}` });

      return NextResponse.json({
        success: true,
        message: `6-Phase Multi-Agent Evaluation completed for ${team.team_name}`,
        result
      });
    } else if (evaluate_all) {
      const participantTeams = db.teams.filter(t => !t.is_admin);
      let evaluatedCount = 0;

      for (const t of participantTeams) {
        try {
          await runEvaluation(t.id, { runId: `eval_batch_${Date.now()}` });
          evaluatedCount++;
        } catch (err: any) {
          console.warn(`[Batch Eval] Skipping team ${t.team_name}: ${err.message}`);
        }
      }

      return NextResponse.json({
        success: true,
        evaluated_count: evaluatedCount,
        message: `Batch evaluation completed for ${evaluatedCount} teams across all 6 phases.`
      });
    } else {
      return NextResponse.json({ error: 'Provide team_id or set evaluate_all to true' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Evaluation process failed' }, { status: 500 });
  }
}
