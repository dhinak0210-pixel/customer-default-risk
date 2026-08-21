import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/jsonDb';

export async function GET() {
  try {
    const db = readDb();
    const notifications = db.notifications || [];
    const settings = db.settings || {};

    return NextResponse.json({
      success: true,
      enable_email: settings.enable_email !== false,
      notifications: notifications.slice(0, 100) // Return last 100 entries
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch notifications log.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { enable_email } = body;

    const db = readDb();
    if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };
    
    db.settings.enable_email = Boolean(enable_email);
    writeDb(db);

    return NextResponse.json({
      success: true,
      message: `Email notifications setting updated to ${db.settings.enable_email ? 'ENABLED' : 'DISABLED'}.`,
      enable_email: db.settings.enable_email
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update email setting.' }, { status: 500 });
  }
}
