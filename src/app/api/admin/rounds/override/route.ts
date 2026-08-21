import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb, ensureTeamRoundStatuses, updateHackathonSettings } from '@/lib/jsonDb';
import { processRoundScheduleState, getScheduleState } from '@/lib/scheduleEngine';
import { notifyRoundClosed } from '../../../../../../lib/notify.js';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { team_id, round, action, force_score, reason } = body;

    if (!round || !action) {
      return NextResponse.json({ error: 'Missing round or action.' }, { status: 400 });
    }

    const roundNum = Number(round) as 1 | 2 | 3;
    if (![1, 2, 3].includes(roundNum)) {
      return NextResponse.json({ error: 'Round must be 1, 2, or 3.' }, { status: 400 });
    }

    const db = readDb();
    ensureTeamRoundStatuses(db);
    const nowIso = new Date().toISOString();

    // Global Admin Round Overrides ("open_now" / "close_now")
    if (action === 'open_now') {
      const updates: any = {
        current_round: roundNum,
        hackathon_phase: 'Submission Open'
      };
      updates[`round_${roundNum}_open`] = true;
      updates[`round_${roundNum}_open_at`] = nowIso;
      updateHackathonSettings(updates);

      return NextResponse.json({
        success: true,
        message: `Round ${roundNum} is now forcibly OPEN.`,
        scheduleState: getScheduleState()
      });
    }

    if (action === 'close_now') {
      const updates: any = {};
      updates[`round_${roundNum}_open`] = false;
      updates[`round_${roundNum}_close_at`] = nowIso;
      updateHackathonSettings(updates);

      // Apply missed-round rule (score = 0, auto_zero = true) to unsubmitted teams
      const activeTeams = db.teams.filter(t => !t.is_admin && !t.voided);
      let zeroCount = 0;

      for (const team of activeTeams) {
        let rs = db.round_status.find(s => s.team_id === team.id && s.round === roundNum);
        if (!rs) {
          rs = {
            id: `rs_${team.id}_r${roundNum}`,
            team_id: team.id,
            round: roundNum,
            status: 'not_submitted',
            score: null,
            weight: roundNum === 1 ? 0.20 : roundNum === 2 ? 0.30 : 0.50,
            scored_at: null
          };
          db.round_status.push(rs);
        }

        if (rs.status === 'not_submitted' || rs.score === null) {
          rs.status = 'scored';
          rs.score = 0;
          rs.auto_zero = true;
          rs.scored_at = nowIso;
          zeroCount++;
          try {
            await notifyRoundClosed(team, roundNum);
          } catch (e) {}
        }
      }

      writeDb(db);

      return NextResponse.json({
        success: true,
        message: `Round ${roundNum} is now forcibly CLOSED. ${zeroCount} unsubmitted teams were auto-zeroed.`,
        scheduleState: getScheduleState()
      });
    }

    // Per-Team Overrides ("reopen" / "force_score")
    if (!team_id) {
      return NextResponse.json({ error: 'Missing team_id for team-level override.' }, { status: 400 });
    }

    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
    }

    const rsIndex = db.round_status.findIndex(rs => rs.team_id === team_id && rs.round === roundNum);
    if (rsIndex === -1) {
      return NextResponse.json({ error: 'Round status record not found.' }, { status: 404 });
    }

    if (action === 'reopen') {
      db.round_status[rsIndex] = {
        ...db.round_status[rsIndex],
        status: 'not_submitted',
        score: null,
        auto_zero: false,
        scored_at: null
      };
      team.submission_status = 'not_started';
    } else if (action === 'force_score') {
      const scoreVal = Math.min(100, Math.max(0, Number(force_score ?? 0)));
      db.round_status[rsIndex] = {
        ...db.round_status[rsIndex],
        status: 'scored',
        score: scoreVal,
        auto_zero: false,
        scored_at: nowIso
      };
    } else {
      return NextResponse.json({ error: 'Invalid action. Must be "open_now", "close_now", "reopen", or "force_score".' }, { status: 400 });
    }

    // Recalculate team final score
    const r1 = db.round_status.find(rs => rs.team_id === team_id && rs.round === 1);
    const r2 = db.round_status.find(rs => rs.team_id === team_id && rs.round === 2);
    const r3 = db.round_status.find(rs => rs.team_id === team_id && rs.round === 3);

    const r1Score = (r1 && r1.score !== null) ? Number(r1.score) : 0;
    const r2Score = (r2 && r2.score !== null) ? Number(r2.score) : 0;
    const r3Score = (r3 && r3.score !== null) ? Number(r3.score) : 0;

    const w1 = db.settings?.round_1_weight || 0.20;
    const w2 = db.settings?.round_2_weight || 0.30;
    const w3 = db.settings?.round_3_weight || 0.50;

    team.final_score = Number((w1 * r1Score + w2 * r2Score + w3 * r3Score).toFixed(2));

    const activeTeams = db.teams.filter(t => !t.is_admin && !t.voided);
    activeTeams.sort((a, b) => (b.final_score || 0) - (a.final_score || 0));
    activeTeams.forEach((t, i) => {
      t.rank = i + 1;
    });

    writeDb(db);

    return NextResponse.json({
      success: true,
      message: action === 'reopen'
        ? `Round ${roundNum} reopened for team "${team.team_name}".`
        : `Round ${roundNum} force-scored to ${force_score} for team "${team.team_name}".`,
      team_id,
      round: roundNum,
      updated_status: db.round_status[rsIndex]
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error executing round override.' }, { status: 500 });
  }
}
