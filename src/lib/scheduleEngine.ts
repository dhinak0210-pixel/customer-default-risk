import { readDb, writeDb, ensureTeamRoundStatuses, RoundStatus } from './jsonDb';
import { notifyRoundOpen, notifyRoundClosed, notifyReminder } from '../../lib/notify.js';

export interface RoundCountdownInfo {
  round: 1 | 2 | 3;
  name: string;
  weightPercent: number;
  openAt: string;
  closeAt: string;
  isOpen: boolean;
  isClosed: boolean;
  isUpcoming: boolean;
  statusText: string;
  countdownSeconds: number;
}

export interface HackathonScheduleState {
  currentRound: number;
  rounds: Record<1 | 2 | 3, RoundCountdownInfo>;
  hackathonPhase: string;
}

/**
  * Processes schedule transitions, automated open/close notifications,
  * deadline reminders (1-2h prior), and missed-round auto-zeros.
  */
export async function processRoundScheduleState(): Promise<{
  updated: boolean;
  actionsTaken: string[];
}> {
  const db = readDb();
  ensureTeamRoundStatuses(db);

  if (!db.settings) return { updated: false, actionsTaken: [] };
  const settings = db.settings;
  const actionsTaken: string[] = [];
  const now = new Date();

  // If schedule timestamps are past or missing, shift them to start from current time
  const r1CloseTime = settings.round_1_close_at ? new Date(settings.round_1_close_at) : new Date(0);
  const r3CloseTime = settings.round_3_close_at ? new Date(settings.round_3_close_at) : new Date(0);

  if (now > r3CloseTime || now > r1CloseTime) {
    // Schedule timestamps have expired; reset/shift to start fresh from today
    shiftScheduleTimestamps(now.toISOString());
    settings.round_1_open = true;
    settings.round_2_open = false;
    settings.round_3_open = false;
    settings.current_round = 1;
    settings.results_published = false;
  }

  // Schedule config
  const roundsConfig = [
    {
      round: 1 as const,
      name: 'Round 1 — Idea Presentation',
      openAtKey: 'round_1_open_at' as const,
      closeAtKey: 'round_1_close_at' as const,
      openFlagKey: 'round_1_open' as const,
      weight: settings.round_1_weight || 0.20
    },
    {
      round: 2 as const,
      name: 'Round 2 — Progress Review',
      openAtKey: 'round_2_open_at' as const,
      closeAtKey: 'round_2_close_at' as const,
      openFlagKey: 'round_2_open' as const,
      weight: settings.round_2_weight || 0.30
    },
    {
      round: 3 as const,
      name: 'Round 3 — Final Output',
      openAtKey: 'round_3_open_at' as const,
      closeAtKey: 'round_3_close_at' as const,
      openFlagKey: 'round_3_open' as const,
      weight: settings.round_3_weight || 0.50
    }
  ];

  let dbModified = false;
  const activeTeams = db.teams.filter(t => !t.is_admin && !t.voided);

  // Initialize notification trackers in settings if missing
  (settings as any).notified_open = (settings as any).notified_open || {};
  (settings as any).notified_reminder = (settings as any).notified_reminder || {};
  (settings as any).notified_closed = (settings as any).notified_closed || {};

  for (const r of roundsConfig) {
    const openTimeStr = settings[r.openAtKey];
    const closeTimeStr = settings[r.closeAtKey];

    if (!openTimeStr || !closeTimeStr) continue;

    const openTime = new Date(openTimeStr);
    const closeTime = new Date(closeTimeStr);

    const isWindowOpen = now >= openTime && now <= closeTime;
    const isPastClose = now > closeTime;
    const isBeforeOpen = now < openTime;

    // Check if manual override flag differs or auto update flag
    if (isWindowOpen && !settings[r.openFlagKey]) {
      settings[r.openFlagKey] = true;
      settings.current_round = r.round;
      settings.hackathon_phase = 'Submission Open';
      dbModified = true;
      actionsTaken.push(`Opened Round ${r.round} at ${now.toISOString()}`);
    } else if (isPastClose && settings[r.openFlagKey]) {
      settings[r.openFlagKey] = false;
      dbModified = true;
      actionsTaken.push(`Closed Round ${r.round} at ${now.toISOString()}`);
    }

    // 1. Trigger notifyRoundOpen at opens_at
    if (now >= openTime && !(settings as any).notified_open[`r${r.round}`]) {
      (settings as any).notified_open[`r${r.round}`] = true;
      dbModified = true;

      for (const team of activeTeams) {
        try {
          await notifyRoundOpen(team, r.round);
        } catch (e) {}
      }
      actionsTaken.push(`Dispatched notifyRoundOpen for Round ${r.round} to ${activeTeams.length} teams.`);
    }

    // 2. Trigger notifyReminder 1-2 hours before closes_at
    const msUntilClose = closeTime.getTime() - now.getTime();
    const hoursUntilClose = msUntilClose / (1000 * 60 * 60);

    if (isWindowOpen && hoursUntilClose <= 2 && hoursUntilClose > 0 && !(settings as any).notified_reminder[`r${r.round}`]) {
      (settings as any).notified_reminder[`r${r.round}`] = true;
      dbModified = true;

      let reminderCount = 0;
      for (const team of activeTeams) {
        const rs = (db.round_status || []).find(s => s.team_id === team.id && s.round === r.round);
        if (rs && rs.status === 'not_submitted') {
          try {
            await notifyReminder(team, r.round, Math.ceil(hoursUntilClose));
            reminderCount++;
          } catch (e) {}
        }
      }
      actionsTaken.push(`Dispatched deadline reminder for Round ${r.round} to ${reminderCount} unsubmitted teams.`);
    }

    // 3. Trigger Missed-Round Rule (auto_zero = true, score = 0) at closes_at
    if (isPastClose && !(settings as any).notified_closed[`r${r.round}`]) {
      (settings as any).notified_closed[`r${r.round}`] = true;
      dbModified = true;

      let zeroCount = 0;
      for (const team of activeTeams) {
        let rs = (db.round_status || []).find(s => s.team_id === team.id && s.round === r.round);
        if (!rs) {
          rs = {
            id: `rs_${team.id}_r${r.round}`,
            team_id: team.id,
            round: r.round,
            status: 'not_submitted',
            score: null,
            weight: r.weight,
            scored_at: null
          };
          db.round_status = db.round_status || [];
          db.round_status.push(rs);
        }

        if (rs.status === 'not_submitted' || rs.score === null) {
          rs.status = 'scored';
          rs.score = 0;
          rs.auto_zero = true;
          rs.scored_at = now.toISOString();
          zeroCount++;

          try {
            await notifyRoundClosed(team, r.round);
          } catch (e) {}
        }
      }
      actionsTaken.push(`Applied auto-zero (score = 0, auto_zero = true) for Round ${r.round} to ${zeroCount} teams.`);
    }
  }

  // Recalculate final weighted score for all teams
  for (const team of activeTeams) {
    const analysis = (db.analysis_results || []).find(a => a.team_id === team.id);

    const r1 = (db.round_status || []).find(s => s.team_id === team.id && s.round === 1);
    const r2 = (db.round_status || []).find(s => s.team_id === team.id && s.round === 2);
    const r3 = (db.round_status || []).find(s => s.team_id === team.id && s.round === 3);

    const s1 = (r1 && r1.score !== null) ? Number(r1.score) : null;
    const s2 = (r2 && r2.score !== null) ? Number(r2.score) : null;
    const s3 = (r3 && r3.score !== null) ? Number(r3.score) : null;

    const w1 = settings.round_1_weight || 0.20;
    const w2 = settings.round_2_weight || 0.30;
    const w3 = settings.round_3_weight || 0.50;

    let totalScore = 0;
    let totalWeight = 0;
    if (s1 !== null) { totalScore += s1 * w1; totalWeight += w1; }
    if (s2 !== null) { totalScore += s2 * w2; totalWeight += w2; }
    if (s3 !== null) { totalScore += s3 * w3; totalWeight += w3; }

    if (analysis && typeof analysis.final_score === 'number' && analysis.final_score > 0) {
      team.final_score = analysis.final_score;
      team.submission_status = 'evaluated';
    } else if (totalWeight > 0) {
      team.final_score = Number((totalScore / totalWeight).toFixed(2));
      if (team.submission_status !== 'submitted') {
        team.submission_status = 'evaluated';
      }
    }
  }

  // Recalculate ranks
  const rankedTeams = [...activeTeams].filter(t => t.final_score !== null && t.final_score !== undefined).sort((a, b) => (b.final_score || 0) - (a.final_score || 0));
  rankedTeams.forEach((t, index) => {
    t.rank = index + 1;
  });

  if (dbModified) {
    writeDb(db);
  }

  return { updated: dbModified, actionsTaken };
}

/**
 * Returns detailed schedule state and countdown metrics.
 */
export function getScheduleState(): HackathonScheduleState {
  const db = readDb();
  ensureTeamRoundStatuses(db);

  const settings = db.settings || {} as any;
  const now = new Date();

  const getCountdown = (round: 1 | 2 | 3, name: string, openKey: string, closeKey: string, flagKey: string, defaultWeight: number): RoundCountdownInfo => {
    const today8am = new Date();
    today8am.setHours(6, 0, 0, 0);
    const defaultOpen = new Date(today8am.getTime() + (round - 1) * 6 * 60 * 60 * 1000).toISOString();
    const defaultClose = new Date(today8am.getTime() + round * 6 * 60 * 60 * 1000).toISOString();

    const openAt = settings[openKey] || defaultOpen;
    const closeAt = settings[closeKey] || defaultClose;
    const openTime = new Date(openAt);
    const closeTime = new Date(closeAt);

    const isBeforeOpen = now < openTime;
    const isPastClose = now > closeTime;
    const isOpen = !isBeforeOpen && !isPastClose;

    let statusText = '';
    let countdownSeconds = 0;

    if (isBeforeOpen) {
      const diffSec = Math.floor((openTime.getTime() - now.getTime()) / 1000);
      countdownSeconds = Math.max(0, diffSec);
      const hours = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      statusText = `Opens in ${hours}h ${mins}m (${openTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    } else if (isOpen) {
      const diffSec = Math.floor((closeTime.getTime() - now.getTime()) / 1000);
      countdownSeconds = Math.max(0, diffSec);
      const hours = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      statusText = `Closes in ${hours}h ${mins}m (${closeTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    } else {
      statusText = `Closed at ${closeTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      countdownSeconds = 0;
    }

    return {
      round,
      name,
      weightPercent: Math.round((settings[`round_${round}_weight`] || defaultWeight) * 100),
      openAt,
      closeAt,
      isOpen,
      isClosed: isPastClose,
      isUpcoming: isBeforeOpen,
      statusText,
      countdownSeconds
    };
  };

  return {
    currentRound: settings.current_round || 1,
    hackathonPhase: settings.hackathon_phase || 'Submission Open',
    rounds: {
      1: getCountdown(1, 'Round 1 — Idea Presentation', 'round_1_open_at', 'round_1_close_at', 'round_1_open', 0.20),
      2: getCountdown(2, 'Round 2 — Progress Review', 'round_2_open_at', 'round_2_close_at', 'round_2_open', 0.30),
      3: getCountdown(3, 'Round 3 — Final Output', 'round_3_open_at', 'round_3_close_at', 'round_3_open', 0.50)
    }
  };
}

/**
  * Admin shift schedule helper: shifts all round timestamps by a given offset in hours/minutes or updates specific round dates.
  */
export function shiftScheduleTimestamps(baseStartDateIso: string): { success: boolean; settings: any } {
  const db = readDb();
  if (!db.settings) return { success: false, settings: null };

  const start = new Date(baseStartDateIso);
  if (isNaN(start.getTime())) return { success: false, settings: db.settings };

  // Calculate timestamps relative to baseStartDate (Day 0 08:00 start)
  // R1: 08:00 (H0) to 12:00 (H4)
  // R2: 18:00 (H10) to 22:00 (H14)
  // R3: Next day 06:00 (H22) to 08:00 (H24)

  const r1Open = new Date(start.getTime());
  const r1Close = new Date(start.getTime() + 4 * 60 * 60 * 1000);

  const r2Open = new Date(start.getTime() + 10 * 60 * 60 * 1000);
  const r2Close = new Date(start.getTime() + 14 * 60 * 60 * 1000);

  const r3Open = new Date(start.getTime() + 22 * 60 * 60 * 1000);
  const r3Close = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  db.settings.start_date = start.toISOString();
  db.settings.round_1_open_at = r1Open.toISOString();
  db.settings.round_1_close_at = r1Close.toISOString();

  db.settings.round_2_open_at = r2Open.toISOString();
  db.settings.round_2_close_at = r2Close.toISOString();

  db.settings.round_3_open_at = r3Open.toISOString();
  db.settings.round_3_close_at = r3Close.toISOString();

  // Reset notification tracking maps when schedule is shifted
  (db.settings as any).notified_open = {};
  (db.settings as any).notified_reminder = {};
  (db.settings as any).notified_closed = {};

  writeDb(db);
  return { success: true, settings: db.settings };
}
