import { NextResponse } from 'next/server';
import { processRoundScheduleState, getScheduleState } from '@/lib/scheduleEngine';

export async function GET(req: Request) {
  try {
    const result = await processRoundScheduleState();
    const scheduleState = getScheduleState();

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      updated: result.updated,
      actionsTaken: result.actionsTaken,
      scheduleState
    });
  } catch (error: any) {
    return NextResponse.json({
      error: error.message || 'Error processing scheduled round engine'
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  return GET(req);
}
