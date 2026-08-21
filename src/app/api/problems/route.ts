import { NextResponse } from 'next/server';
import { readDb } from '@/lib/jsonDb';
import { lockProblemStatement } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const db = readDb();
    let list = db.problem_statements;

    if (category) {
      list = list.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    if (status) {
      list = list.filter(p => p.status === status);
    }

    if (search) {
      const query = search.toLowerCase();
      list = list.filter(p => 
        p.title.toLowerCase().includes(query) || 
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    }

    const problemsWithCapacity = list.map(p => {
      const teamsCount = db.teams.filter(t => t.problem_statement_id === p.id).length;
      const isFull = teamsCount >= 4;
      return {
        ...p,
        teams_count: teamsCount,
        max_capacity: 4,
        is_full: isFull,
        status: isFull ? 'taken' : 'open'
      };
    });

    return NextResponse.json({
      total: problemsWithCapacity.length,
      openCount: problemsWithCapacity.filter(p => !p.is_full).length,
      takenCount: problemsWithCapacity.filter(p => p.is_full).length,
      problems: problemsWithCapacity
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch problem statements' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { team_id, problem_id } = body;

    if (!team_id || !problem_id) {
      return NextResponse.json({ error: 'Team ID and Problem ID are required.' }, { status: 400 });
    }

    const result = lockProblemStatement(team_id, problem_id);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 409 }); // 409 Conflict
    }

    return NextResponse.json({ success: true, problem: result.problem });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Locking operation failed' }, { status: 500 });
  }
}
