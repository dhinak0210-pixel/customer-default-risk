import { NextRequest, NextResponse } from 'next/server';
import { 
  readDb, 
  writeDb,
  addProblemStatement, 
  bulkAddProblemStatements,
  deleteProblemStatement,
  deleteAllProblemStatements
} from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = readDb();
    const problems = db.problem_statements.map(p => {
      let taken_by_team_name = null;
      let taken_by_leader_email = null;
      if (p.taken_by_team_id) {
        const team = db.teams.find(t => t.id === p.taken_by_team_id);
        if (team) {
          taken_by_team_name = team.team_name;
          taken_by_leader_email = team.leader_email;
        }
      }
      return {
        ...p,
        taken_by_team_name,
        taken_by_leader_email
      };
    });

    const openCount = problems.filter(p => p.status === 'open').length;
    const takenCount = problems.filter(p => p.status === 'taken').length;

    return NextResponse.json({
      success: true,
      total: problems.length,
      openCount,
      takenCount,
      problems
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch problem statements' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Handle Bulk Add Mode
    if (body.mode === 'bulk' || Array.isArray(body.problems)) {
      const items = Array.isArray(body.problems) ? body.problems : [];
      if (items.length === 0) {
        return NextResponse.json({ error: 'No problem statement items provided in bulk array.' }, { status: 400 });
      }

      const created = bulkAddProblemStatements(items);
      return NextResponse.json({
        success: true,
        count: created.length,
        message: `Successfully created ${created.length} problem statements!`,
        problems: created
      });
    }

    // Handle Single Add Mode
    const { title, category, description, dataset_link, prize } = body;

    if (!title || !category || !description) {
      return NextResponse.json(
        { error: 'Title, Category, and Description are required.' },
        { status: 400 }
      );
    }

    const problem = addProblemStatement({
      title,
      category,
      description,
      dataset_link,
      prize
    });

    return NextResponse.json({
      success: true,
      message: `Problem statement "${title}" successfully created!`,
      problem
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create problem statement' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, category, description, dataset_link, prize, status, disabled } = body;

    if (!id) {
      return NextResponse.json({ error: 'Problem statement ID is required.' }, { status: 400 });
    }

    const db = readDb();
    const problem = db.problem_statements.find(p => p.id === id);

    if (!problem) {
      return NextResponse.json({ error: 'Problem statement not found.' }, { status: 404 });
    }

    if (title !== undefined) problem.title = title;
    if (category !== undefined) problem.category = category;
    if (description !== undefined) problem.description = description;
    if (dataset_link !== undefined) problem.dataset_link = dataset_link;
    if (prize !== undefined) problem.prize = prize;
    if (status !== undefined) problem.status = status;

    if (disabled !== undefined) {
      problem.disabled = Boolean(disabled);
      
      // If disabled, release the problem if it was taken by a team
      if (problem.disabled && problem.taken_by_team_id) {
        const teamId = problem.taken_by_team_id;
        const team = db.teams.find(t => t.id === teamId);
        if (team) {
          team.problem_statement_id = null;
        }
        problem.status = 'open';
        problem.taken_by_team_id = null;
      }
    }

    writeDb(db);

    return NextResponse.json({
      success: true,
      message: 'Problem statement updated successfully!',
      problem
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update problem statement' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const mode = searchParams.get('mode');

    if (mode === 'all') {
      const result = deleteAllProblemStatements();
      return NextResponse.json({
        success: true,
        count: result.count,
        message: `Successfully deleted all ${result.count} problem statements.`
      });
    }

    if (!id) {
      return NextResponse.json({ error: 'id query parameter is required' }, { status: 400 });
    }

    const result = deleteProblemStatement(id);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Problem statement successfully deleted.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete problem statement' }, { status: 500 });
  }
}
