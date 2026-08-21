import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/jsonDb';
import { runEvaluation } from '../../../../../lib/judge/orchestrator.js';
import { runConcurrently } from '../../../../../lib/judge/concurrency.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const db = readDb();
    const targetTeams = db.teams.filter(t => {
      const hasSubmission = db.project_submissions.some(s => s.team_id === t.id);
      return hasSubmission;
    });

    if (targetTeams.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No teams with project submissions found to evaluate.',
        queued_count: 0
      });
    }

    const batchId = `batch_${Date.now()}`;
    console.log(`🚀 [Batch Evaluator] Initializing Batch ID ${batchId} for ${targetTeams.length} teams...`);

    // Async batch runner queue (2 teams concurrently)
    const batchTasks = targetTeams.map(team => async () => {
      try {
        console.log(`[Batch Queue] Starting evaluation for "${team.team_name}" (${team.id})...`);
        await runEvaluation(team.id, { batchId });
        await new Promise(r => setTimeout(r, 2000)); // 2s rate limit delay
      } catch (err: any) {
        console.error(`[Batch Queue Error] Team ${team.id} failed:`, err.message);
      }
    });

    // Run batch asynchronously in background
    runConcurrently(batchTasks, 2).catch(err => {
      console.error('[Batch Queue Global Error]:', err);
    });

    return NextResponse.json({
      success: true,
      batch_id: batchId,
      message: `Batch evaluation initialized for ${targetTeams.length} teams.`,
      queued_count: targetTeams.length,
      teams: targetTeams.map(t => ({ id: t.id, name: t.team_name }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to start batch evaluation' }, { status: 500 });
  }
}
