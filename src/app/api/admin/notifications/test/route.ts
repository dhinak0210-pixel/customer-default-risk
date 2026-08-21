import { NextRequest, NextResponse } from 'next/server';
import { sendMail } from '../../../../../../lib/notify';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { recipient } = body;

    const targetEmail = recipient || 'dhina7250@gmail.com';

    const subject = '🧪 Brevo SMTP Test Email — 24-Hour Analytics Hackathon';
    const html = `
      <div style="font-family: Arial, sans-serif; background-color: #090d16; color: #f1f5f9; padding: 30px; border-radius: 16px; max-width: 600px; margin: 0 auto; border: 1px solid #1e293b;">
        <h1 style="color: #38bdf8; text-align: center;">🚀 Test Notification Delivered!</h1>
        <p>This email verifies that your <strong>Brevo SMTP Integration</strong> and notification engine are fully configured and functional.</p>
        <div style="background: #0f172a; padding: 15px; border-radius: 8px; border: 1px solid #334155; margin: 20px 0;">
          <p style="margin: 0; font-family: monospace; color: #4ade80;">SMTP Host: ${process.env.SMTP_HOST || 'smtp-relay.brevo.com'}</p>
          <p style="margin: 5px 0 0 0; font-family: monospace; color: #cbd5e1;">Target Recipient: ${targetEmail}</p>
          <p style="margin: 5px 0 0 0; font-family: monospace; color: #cbd5e1;">Timestamp: ${new Date().toISOString()}</p>
        </div>
        <p style="text-align: center; color: #64748b; font-size: 12px;">24-Hour Analytics Hackathon Admin System</p>
      </div>
    `;

    const result = await sendMail({
      to: targetEmail,
      subject,
      html,
      teamId: 'admin_test',
      type: 'TEST_EMAIL'
    });

    return NextResponse.json({
      success: true,
      message: `Test email attempt finished for ${targetEmail}.`,
      result
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error executing test email send.' }, { status: 500 });
  }
}
