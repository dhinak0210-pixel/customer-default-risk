import { NextRequest, NextResponse } from 'next/server';
import { runEvaluation } from '../../../../../lib/judge/orchestrator.js';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { teamId } = body;

    if (!teamId) {
      return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
    }

    const runId = `run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Trigger async execution without blocking HTTP response
    runEvaluation(teamId, { runId }).catch(err => {
      console.error(`[Background Orchestrator Error] Run ID ${runId} failed:`, err);
    });

    return NextResponse.json({
      success: true,
      message: 'Multi-agent evaluation run initialized.',
      runId,
      teamId,
      status: 'running'
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to start evaluation run' }, { status: 500 });
  }
}
