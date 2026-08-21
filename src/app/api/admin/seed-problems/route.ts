import { NextResponse } from 'next/server';
import { readDb, writeDb, ProblemStatement } from '@/lib/jsonDb';
import { SEED_PROBLEMS } from '@/lib/seed';
import { clearProblemContextCache } from '../../../../../lib/judge/problemContext.js';

export async function POST() {
  try {
    const db = readDb();
    
    // Clear and reload all 70 problem statements with open status and null taken_by_team_id
    const freshProblems: ProblemStatement[] = SEED_PROBLEMS.map((p, idx) => ({
      id: `ps_${idx + 1}`,
      title: p.title,
      category: p.category,
      description: p.description,
      dataset_link: p.dataset_link,
      prize: p.prize || "₹50,000 / $600",
      status: 'open',
      taken_by_team_id: null,
      created_at: new Date().toISOString()
    }));

    db.problem_statements = freshProblems;
    writeDb(db);
    clearProblemContextCache();

    console.log(`[Admin API] Successfully seeded/reset ${freshProblems.length} problem statements.`);

    return NextResponse.json({
      success: true,
      count: freshProblems.length,
      message: `Successfully loaded and reset ${freshProblems.length} exclusive problem statements to open status.`
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to load 70 problem statements' },
      { status: 500 }
    );
  }
}
