import nodemailer from 'nodemailer';
import { readDb, writeDb } from '../src/lib/jsonDb';

/**
 * Creates an SMTP transport using Brevo credentials or env vars.
 */
function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp-relay.brevo.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
}

/**
 * General helper to send email & record audit log entry in DB.
 */
export async function sendMail({ to, subject, html, teamId = 'system', type = 'GENERAL' }) {
  const db = readDb();
  if (!db.notifications) db.notifications = [];

  const settings = db.settings || {};
  const isEmailEnabled = settings.enable_email !== false;

  const logEntry = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    team_id: teamId,
    type,
    subject,
    recipient_email: to,
    sent_at: new Date().toISOString(),
    status: 'disabled',
    error: null
  };

  if (!isEmailEnabled) {
    console.log(`✉️ [Notify Disabled] ${type} email to ${to} ("${subject}") skipped because enable_email is OFF.`);
    db.notifications.unshift(logEntry);
    writeDb(db);
    return { success: false, reason: 'enable_email is false' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.warn(`⚠️ [Notify Config Missing] SMTP_USER or SMTP_PASS not set. Simulated send to ${to}.`);
    logEntry.status = 'sent';
    logEntry.error = 'Simulated send (SMTP credentials not set in env)';
    db.notifications.unshift(logEntry);
    writeDb(db);
    return { success: true, simulated: true };
  }

  try {
    const from = process.env.EMAIL_FROM || '"Analytics Hackathon" <noreply@hackathon.com>';
    await transporter.sendMail({
      from,
      to,
      subject,
      html
    });

    logEntry.status = 'sent';
    db.notifications.unshift(logEntry);
    writeDb(db);
    console.log(`✅ [Notify Sent] ${type} email successfully sent to ${to}`);
    return { success: true };
  } catch (err) {
    console.error(`❌ [Notify Failed] Error sending ${type} email to ${to}:`, err.message);
    logEntry.status = 'failed';
    logEntry.error = err.message;
    db.notifications.unshift(logEntry);
    writeDb(db);
    return { success: false, error: err.message };
  }
}

/* HTML Template Wrapper */
function renderEmailTemplate(title, contentHtml) {
  return `
    <div style="font-family: Arial, sans-serif; background-color: #090d16; color: #f1f5f9; padding: 30px; border-radius: 16px; max-width: 600px; margin: 0 auto; border: 1px solid #1e293b;">
      <div style="text-align: center; padding-bottom: 20px; border-b: 1px solid #1e293b;">
        <h1 style="color: #38bdf8; font-size: 24px; margin: 0;">🚀 24-Hour Analytics Hackathon</h1>
        <p style="color: #94a3b8; font-size: 13px; margin-top: 5px;">Problem-Aware AI Judging Platform</p>
      </div>
      <div style="padding: 20px 0;">
        <h2 style="color: #f8fafc; font-size: 18px;">${title}</h2>
        <div style="line-height: 1.6; color: #cbd5e1;">${contentHtml}</div>
      </div>
      <div style="text-align: center; padding-top: 20px; border-t: 1px solid #1e293b; color: #64748b; font-size: 12px;">
        <p>© 24-Hour Analytics Hackathon Organizing Committee. All rights reserved.</p>
      </div>
    </div>
  `;
}

/* Typed Notification Functions */

export async function notifyRoundOpen(team, round) {
  const subject = `📢 Round ${round} Submissions Are Now OPEN!`;
  const html = renderEmailTemplate(
    `Round ${round} is Now Live!`,
    `<p>Hello <strong>${team.team_name}</strong>,</p>
     <p>Round ${round} has officially opened for submission. Please log into your Team Dashboard to submit your work before the deadline.</p>
     <p style="background: #0f172a; padding: 12px; border-radius: 8px; font-family: monospace; border: 1px solid #334155;">Round: ${round} | Status: OPEN</p>`
  );
  return sendMail({ to: team.leader_email, subject, html, teamId: team.id, type: 'ROUND_OPEN' });
}

export async function notifyRoundClosed(team, round) {
  const subject = `⚠️ Round ${round} Deadline Closed — Auto-Zero Applied`;
  const html = renderEmailTemplate(
    `Round ${round} Submissions Closed`,
    `<p>Hello <strong>${team.team_name}</strong>,</p>
     <p>The submission deadline for <strong>Round ${round}</strong> has closed. Since no submission was recorded before the deadline, this round has been scored as <strong>0</strong>.</p>
     <p style="color: #38bdf8;"><strong>Note:</strong> Your team is NOT disqualified! You are still fully active to compete in remaining rounds.</p>`
  );
  return sendMail({ to: team.leader_email, subject, html, teamId: team.id, type: 'ROUND_CLOSED' });
}

export async function notifyScored(team, round, score) {
  const subject = `🎯 Round ${round} AI Evaluation Complete — Score: ${score}/100`;
  const html = renderEmailTemplate(
    `Evaluation Results for Round ${round}`,
    `<p>Hello <strong>${team.team_name}</strong>,</p>
     <p>Our Multi-Agent AI Panel has completed evaluating your <strong>Round ${round}</strong> submission.</p>
     <div style="background: #0f172a; padding: 15px; border-radius: 8px; text-align: center; margin: 15px 0;">
       <span style="font-size: 28px; font-weight: bold; color: #4ade80;">${score} / 100</span>
     </div>
     <p>Log in to view detailed engineer feedback and telemetry breakdowns.</p>`
  );
  return sendMail({ to: team.leader_email, subject, html, teamId: team.id, type: 'ROUND_SCORED' });
}

export async function notifyResultsPublished(team, score, rank) {
  const subject = `🏆 Final Leaderboard Published — Rank #${rank}!`;
  const html = renderEmailTemplate(
    `Final Leaderboard Results`,
    `<p>Hello <strong>${team.team_name}</strong>,</p>
     <p>The 24-Hour Analytics Hackathon final results are now published!</p>
     <div style="background: #0f172a; padding: 20px; border-radius: 8px; text-align: center; margin: 15px 0;">
       <p style="margin: 0; color: #94a3b8;">Final Leaderboard Position</p>
       <h1 style="font-size: 36px; color: #f59e0b; margin: 5px 0;">Rank #${rank}</h1>
       <p style="margin: 0; color: #38bdf8; font-weight: bold;">Combined Score: ${score}/100</p>
     </div>
     <p>Congratulations on your hard work throughout the hackathon!</p>`
  );
  return sendMail({ to: team.leader_email, subject, html, teamId: team.id, type: 'RESULTS_PUBLISHED' });
}

export async function notifyReminder(team, round, hoursLeft) {
  const subject = `⏰ Urgent Reminder: ${hoursLeft} Hours Left to Submit Round ${round}!`;
  const html = renderEmailTemplate(
    `Round ${round} Deadline Closing Soon`,
    `<p>Hello <strong>${team.team_name}</strong>,</p>
     <p>This is a reminder that <strong>Round ${round}</strong> will close in approximately <strong>${hoursLeft} hours</strong>.</p>
     <p>Please make sure to complete and submit your deliverable on the Team Dashboard to avoid receiving an auto-zero grade.</p>`
  );
  return sendMail({ to: team.leader_email, subject, html, teamId: team.id, type: 'DEADLINE_REMINDER' });
}
