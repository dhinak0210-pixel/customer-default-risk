import { NextRequest, NextResponse } from 'next/server';
import { getSettings, updateSettings } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = getSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { hackathon_phase } = body;

    if (!hackathon_phase) {
      return NextResponse.json({ error: 'hackathon_phase is required' }, { status: 400 });
    }

    const settings = updateSettings(hackathon_phase);
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update settings' }, { status: 500 });
  }
}
