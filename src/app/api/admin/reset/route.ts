import { NextRequest, NextResponse } from 'next/server';
import { resetDatabaseToEmpty } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const result = resetDatabaseToEmpty();
    return NextResponse.json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to reset database' }, { status: 500 });
  }
}
