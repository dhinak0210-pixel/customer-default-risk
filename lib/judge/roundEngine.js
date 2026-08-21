import { readDb, writeDb, ensureTeamRoundStatuses } from '../../src/lib/jsonDb';
import { notifyRoundClosed } from '../notify';

/**
 * Checks round deadline timestamps and boolean flags, applying auto-zero (0)
 * for teams that missed the submission window without disqualifying them.
 */
export async function processRoundDeadlinesAndAutoZero() {
  const db = readDb();
  ensureTeamRoundStatuses(db);

  const settings = db.settings || {};
  const now = new Date();
  const nowIso = now.toISOString();

  const roundConfigs = [
    {
      round: 1,
      isOpenFlag: settings.round_1_open !== false,
      closeAt: settings.round_1_close_at || null,
      weight: settings.round_1_weight ?? 0.20
    },
    {
      round: 2,
      isOpenFlag: settings.round_2_open !== false,
      closeAt: settings.round_2_close_at || null,
      weight: settings.round_2_weight ?? 0.30
    },
    {
      round: 3,
      isOpenFlag: settings.round_3_open !== false,
      closeAt: settings.round_3_close_at || null,
      weight: settings.round_3_weight ?? 0.50
    }
  ];

  let modifiedCount = 0;
  const autoZeroedTeams = [];

  for (const config of roundConfigs) {
    const isPastDeadline = config.closeAt ? new Date(config.closeAt) <= now : false;
    const isClosed = !config.isOpenFlag || isPastDeadline;

    if (!isClosed) continue;

    // Find all non-admin, non-voided teams missing a submission for this closed round
    const activeTeams = db.teams.filter(t => !t.is_admin && !t.voided);

    for (const team of activeTeams) {
      const rsIndex = db.round_status.findIndex(rs => rs.team_id === team.id && rs.round === config.round);
      
      if (rsIndex !== -1) {
        const currentRs = db.round_status[rsIndex];
        if (currentRs.status === 'not_submitted') {
          db.round_status[rsIndex] = {
            ...currentRs,
            status: 'scored',
            score: 0,
            auto_zero: true,
            weight: config.weight,
            scored_at: nowIso
          };
          modifiedCount++;
          autoZeroedTeams.push({ team, round: config.round });
        }
      }
    }
  }

  if (modifiedCount > 0) {
    // Recalculate combined final scores and rankings for all teams
    const teamScores = [];
    db.teams.forEach(team => {
      if (team.is_admin || team.voided) return;

      const r1 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 1);
      const r2 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 2);
      const r3 = db.round_status.find(rs => rs.team_id === team.id && rs.round === 3);

      const r1Score = (r1 && r1.score !== null) ? Number(r1.score) : 0;
      const r2Score = (r2 && r2.score !== null) ? Number(r2.score) : 0;
      const r3Score = (r3 && r3.score !== null) ? Number(r3.score) : 0;

      const finalScore = Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));
      team.final_score = finalScore;
      teamScores.push({ team_id: team.id, score: finalScore });
    });

    // Update ranks
    teamScores.sort((a, b) => b.score - a.score);
    teamScores.forEach((item, index) => {
      const t = db.teams.find(tm => tm.id === item.team_id);
      if (t) t.rank = index + 1;
    });

    writeDb(db);
    console.log(`⏰ [Auto-Zero Engine] Applied auto-zero score (0) to ${modifiedCount} team round(s).`);

    // Send notifications asynchronously if enabled
    for (const item of autoZeroedTeams) {
      notifyRoundClosed(item.team, item.round).catch(() => {});
    }
  }

  return { modifiedCount, autoZeroedTeams };
}
