import { NextResponse } from 'next/server';
import { readDb, updateHackathonSettings, setResultsPublished, getSettings } from '@/lib/jsonDb';
import { processRoundScheduleState, getScheduleState, shiftScheduleTimestamps } from '@/lib/scheduleEngine';

export async function GET(req: Request) {
  try {
    // Process automatic schedule transitions (auto-zero, emails, reminders)
    await processRoundScheduleState();

    const db = readDb();
    const settings = getSettings();
    const scheduleState = getScheduleState();

    const teamsMatrix = db.teams
      .filter(t => !t.is_admin)
      .map(t => {
        const problem = t.problem_statement_id ? db.problem_statements.find(p => p.id === t.problem_statement_id) : null;
        const roundStatuses = (db.round_status || []).filter(rs => rs.team_id === t.id).sort((a, b) => a.round - b.round);
        const r1 = (db.round_1_ideas || []).find(r => r.team_id === t.id) || null;
        const r2 = (db.round_2_progress || []).find(r => r.team_id === t.id) || null;
        const r3 = (db.round_3_final || []).find(r => r.team_id === t.id) || null;
        const analysis = (db.analysis_results || []).find(a => a.team_id === t.id) || null;

        return {
          team: t,
          problem,
          roundStatuses,
          r1,
          r2,
          r3,
          analysis,
          finalScore: t.final_score,
          rank: t.rank
        };
      });

    return NextResponse.json({
      settings,
      scheduleState,
      matrix: teamsMatrix
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch admin rounds matrix' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      round_1_open,
      round_2_open,
      round_3_open,
      current_round,
      results_published,
      // Adjust timestamps payload
      shift_start_date,
      round_1_open_at,
      round_1_close_at,
      round_1_weight,
      round_2_open_at,
      round_2_close_at,
      round_2_weight,
      round_3_open_at,
      round_3_close_at,
      round_3_weight
    } = body;

    // Handle shift_start_date
    if (shift_start_date) {
      shiftScheduleTimestamps(shift_start_date);
    }

    const updates: any = {};
    if (typeof round_1_open === 'boolean') updates.round_1_open = round_1_open;
    if (typeof round_2_open === 'boolean') updates.round_2_open = round_2_open;
    if (typeof round_3_open === 'boolean') updates.round_3_open = round_3_open;
    if (typeof current_round === 'number') updates.current_round = current_round;

    if (round_1_open_at) updates.round_1_open_at = round_1_open_at;
    if (round_1_close_at) updates.round_1_close_at = round_1_close_at;
    if (typeof round_1_weight === 'number') updates.round_1_weight = round_1_weight;

    if (round_2_open_at) updates.round_2_open_at = round_2_open_at;
    if (round_2_close_at) updates.round_2_close_at = round_2_close_at;
    if (typeof round_2_weight === 'number') updates.round_2_weight = round_2_weight;

    if (round_3_open_at) updates.round_3_open_at = round_3_open_at;
    if (round_3_close_at) updates.round_3_close_at = round_3_close_at;
    if (typeof round_3_weight === 'number') updates.round_3_weight = round_3_weight;

    let updatedSettings = updateHackathonSettings(updates);

    if (typeof results_published === 'boolean') {
      updatedSettings = setResultsPublished(results_published);
    }

    // Evaluate state immediately
    await processRoundScheduleState();
    const updatedScheduleState = getScheduleState();

    return NextResponse.json({
      success: true,
      message: 'Hackathon round schedule and settings updated successfully!',
      settings: updatedSettings,
      scheduleState: updatedScheduleState
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update round settings' }, { status: 500 });
  }
}
