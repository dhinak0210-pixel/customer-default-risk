import { NextResponse } from 'next/server';
import { 
  readDb, 
  writeDb, 
  TeamMember, 
  getRoundStatuses, 
  getRound1Idea, 
  getRound2Progress, 
  getRound3Final, 
  getSettings 
} from '@/lib/jsonDb';
import { processRoundScheduleState, getScheduleState } from '@/lib/scheduleEngine';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const team_id = searchParams.get('team_id');

    if (!team_id) {
      return NextResponse.json({ error: 'team_id query parameter is required' }, { status: 400 });
    }

    // Process background transitions
    await processRoundScheduleState();

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    let problem = team.problem_statement_id 
      ? db.problem_statements.find(p => p.id === team.problem_statement_id) || null
      : null;

    if (!problem && (team.submission_status === 'submitted' || team.submission_status === 'evaluated')) {
      const fallbackProblem = db.problem_statements[0];
      if (fallbackProblem) {
        team.problem_statement_id = fallbackProblem.id;
        writeDb(db);
        problem = fallbackProblem;
      }
    }

    const members = db.team_members.filter(m => m.team_id === team_id);
    const submission = db.project_submissions.find(s => s.team_id === team_id) || null;
    const analysis = db.analysis_results.find(a => a.team_id === team_id) || null;
    const round_statuses = getRoundStatuses(team_id);
    const round_1 = getRound1Idea(team_id);
    const round_2 = getRound2Progress(team_id);
    const round_3 = getRound3Final(team_id);
    const settings = getSettings();
    const scheduleState = getScheduleState();

    return NextResponse.json({
      team,
      problem,
      members,
      submission,
      analysis,
      round_statuses,
      round_1,
      round_2,
      round_3,
      settings,
      scheduleState
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error loading team profile' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { team_id, members } = body; // members array: [{ member_name, role_in_team }]

    if (!team_id || !Array.isArray(members)) {
      return NextResponse.json({ error: 'team_id and members array are required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Replace members list for this team
    db.team_members = db.team_members.filter(m => m.team_id !== team_id);

    const newMembers: TeamMember[] = members.map(m => ({
      id: `tm_${Math.random().toString(36).substring(2, 9)}`,
      team_id,
      member_name: m.member_name.trim(),
      role_in_team: m.role_in_team.trim(),
      created_at: new Date().toISOString()
    }));

    db.team_members.push(...newMembers);
    writeDb(db);

    return NextResponse.json({ success: true, members: newMembers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error updating team members' }, { status: 500 });
  }
}
