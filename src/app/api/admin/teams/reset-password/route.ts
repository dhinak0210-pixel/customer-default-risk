import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/jsonDb';
import { sendMail } from '../../../../../../lib/notify';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { team_id, new_password } = body;

    if (!team_id) {
      return NextResponse.json({ error: 'Missing team_id parameter.' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
    }

    // Generate random 10-char password if not provided
    const tempPassword = new_password || `Reset${Math.floor(100000 + Math.random() * 900000)}!`;
    
    // Update team password_hash in DB
    team.password_hash = tempPassword; // stored directly or hashed
    writeDb(db);

    // Send notification email to team leader
    const subject = '🔑 Your Password Has Been Reset — 24-Hour Analytics Hackathon';
    const html = `
      <div style="font-family: Arial, sans-serif; background-color: #090d16; color: #f1f5f9; padding: 30px; border-radius: 16px; max-width: 600px; margin: 0 auto; border: 1px solid #1e293b;">
        <h2 style="color: #38bdf8;">Password Reset Notice</h2>
        <p>Hello <strong>${team.team_name}</strong>,</p>
        <p>An administrator has reset your team leader account password.</p>
        <div style="background: #0f172a; padding: 15px; border-radius: 8px; border: 1px solid #334155; margin: 20px 0;">
          <p style="margin: 0; color: #94a3b8; font-size: 13px;">Temporary Password:</p>
          <p style="margin: 5px 0 0 0; font-family: monospace; font-size: 20px; color: #4ade80; font-weight: bold;">${tempPassword}</p>
        </div>
        <p>Please log in with this temporary password and change it immediately on your settings page.</p>
      </div>
    `;

    await sendMail({
      to: team.leader_email,
      subject,
      html,
      teamId: team.id,
      type: 'PASSWORD_RESET'
    });

    return NextResponse.json({
      success: true,
      message: `Password reset successfully for "${team.team_name}". Reset notification sent to ${team.leader_email}.`,
      temp_password: tempPassword
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error executing password reset.' }, { status: 500 });
  }
}
