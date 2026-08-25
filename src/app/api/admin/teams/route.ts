import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb, adminOverrideScore } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = readDb();
    
    // Join teams with problem statements, submissions, and analysis_results (excluding admin user)
    const participantTeams = db.teams.filter(t => !t.is_admin && t.leader_email !== 'dhina7250@gmail.com' && t.id !== 'team_admin_root');

    const teams = participantTeams.map(team => {
      const problem = db.problem_statements.find(p => p.id === team.problem_statement_id) || null;
      const submission = db.project_submissions.find(s => s.team_id === team.id) || null;
      const analysis = db.analysis_results.find(a => a.team_id === team.id) || null;

      return {
        ...team,
        problem_statement: problem ? { id: problem.id, title: problem.title, category: problem.category } : null,
        submission: submission ? {
          title: submission.title,
          description: submission.description,
          demo_link: submission.demo_link,
          github_url: submission.github_url,
          photos: submission.photos,
          submitted_at: submission.submitted_at
        } : null,
        analysis
      };
    });

    // Sort by rank ascending (nulls last)
    teams.sort((a, b) => {
      if (a.rank === null) return 1;
      if (b.rank === null) return -1;
      return a.rank - b.rank;
    });

    return NextResponse.json({ success: true, count: teams.length, teams });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch teams' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { team_id, new_score, admin_notes, action, void_reason } = body;

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
    }

    // Support Void / Unvoid Action (Rule 3c)
    if (action === 'void' || action === 'unvoid') {
      if (action === 'void') {
        team.voided = true;
        team.void_reason = void_reason || 'Voided by administrator';
        
        // Release taken problem statement back to open
        if (team.problem_statement_id) {
          const problem = db.problem_statements.find(p => p.id === team.problem_statement_id);
          if (problem) {
            problem.status = 'open';
            problem.taken_by_team_id = null;
          }
          team.problem_statement_id = null;
        }
        team.rank = null;
      } else {
        team.voided = false;
        team.void_reason = null;
      }

      // Recalculate ranks across remaining non-voided teams
      const activeTeams = db.teams.filter(t => !t.is_admin && !t.voided);
      activeTeams.sort((a, b) => (b.final_score || 0) - (a.final_score || 0));
      activeTeams.forEach((t, i) => {
        t.rank = i + 1;
      });

      writeDb(db);

      return NextResponse.json({
        success: true,
        message: action === 'void' ? `Team "${team.team_name}" voided and excluded.` : `Team "${team.team_name}" un-voided and restored.`,
        team
      });
    }

    // Default: Score override
    if (typeof new_score !== 'number') {
      return NextResponse.json({ error: 'new_score (number) is required for score override' }, { status: 400 });
    }

    const result = adminOverrideScore(team_id, new_score, admin_notes);
    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to override score' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Score successfully updated by admin!',
      team: result.team,
      analysis: result.analysis
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update team' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { team_name, leader_name, leader_email, password } = body;

    if (!team_name || !leader_name || !leader_email || !password) {
      return NextResponse.json(
        { error: 'Team Name, Leader Name, Leader Email, and Password are required.' },
        { status: 400 }
      );
    }

    const { registerTeam } = await import('@/lib/auth');
    const result = registerTeam({
      team_name: team_name.trim(),
      leader_name: leader_name.trim(),
      leader_email: leader_email.trim(),
      password
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Team "${team_name}" successfully provisioned!`,
      team: result.team
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create team' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const team_id = searchParams.get('team_id');
    const mode = searchParams.get('mode');

    if (mode === 'all') {
      const { deleteAllTeams } = await import('@/lib/jsonDb');
      const result = deleteAllTeams();
      return NextResponse.json({
        success: true,
        count: result.count,
        message: `Successfully deleted all ${result.count} participating teams.`
      });
    }

    if (!team_id) {
      return NextResponse.json({ error: 'team_id query parameter is required' }, { status: 400 });
    }

    const { deleteTeam } = await import('@/lib/jsonDb');
    const result = deleteTeam(team_id);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Team successfully removed.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete team' }, { status: 500 });
  }
}
