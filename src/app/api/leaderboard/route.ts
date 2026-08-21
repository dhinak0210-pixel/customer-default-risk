import { NextRequest, NextResponse } from 'next/server';
import { readDb, isResultsPublished, setResultsPublished } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const isPreview = searchParams.get('preview') === 'true';
    const published = isResultsPublished();

    // If not published and not in preview mode, return published status
    if (!published && !isPreview) {
      return NextResponse.json({
        published: false,
        totalEvaluated: 0,
        leaderboard: [],
        message: 'Hackathon results are coming soon. The leaderboard has not been published yet.'
      });
    }

    const db = readDb();

    // Filter evaluated teams and sort by final_score descending
    const leaderboard = db.teams
      .filter(t => t.submission_status === 'evaluated' && t.final_score !== null && t.final_score !== undefined)
      .sort((a, b) => (b.final_score || 0) - (a.final_score || 0))
      .map((team, index) => {
        const problem = team.problem_statement_id 
          ? db.problem_statements.find(p => p.id === team.problem_statement_id) || null
          : null;
        const submission = db.project_submissions.find(s => s.team_id === team.id) || null;
        const analysis = db.analysis_results.find(a => a.team_id === team.id) || null;

        const roundStatuses = (db.round_status || []).filter(rs => rs.team_id === team.id);
        const r1 = (db.round_1_ideas || []).find(r => r.team_id === team.id) || null;
        const r2 = (db.round_2_progress || []).find(r => r.team_id === team.id) || null;
        const r3 = (db.round_3_final || []).find(r => r.team_id === team.id) || null;

        return {
          rank: index + 1,
          team_id: team.id,
          team_name: team.team_name,
          leader_name: team.leader_name,
          leader_email: team.leader_email,
          problem_title: problem ? problem.title : 'Data Challenge',
          problem_category: problem ? problem.category : 'Data Analytics',
          submission_title: submission ? submission.title : 'Project Submission',
          demo_link: submission ? submission.demo_link : (r3?.demo_url || ''),
          github_url: submission ? submission.github_url : (r3?.github_url || ''),
          final_score: team.final_score,
          round_statuses: roundStatuses,
          r1_score: roundStatuses.find(rs => rs.round === 1)?.score || 0,
          r2_score: roundStatuses.find(rs => rs.round === 2)?.score || 0,
          r3_score: roundStatuses.find(rs => rs.round === 3)?.score || 0,
          r2_completion_percent: r2 ? r2.completion_percent : 0,
          has_demo_bonus: Boolean(r3?.demo_url),
          agent_scores: analysis ? analysis.agent_scores_json : {},
          engineer_feedback: analysis ? analysis.engineer_feedback_json : {},
          demo_checklist: analysis ? analysis.demo_checklist_json : [],
          demo_screenshots: analysis ? analysis.demo_screenshots_json : [],
          anomaly_flags: analysis ? analysis.anomaly_flags_json : []
        };
      });

    return NextResponse.json({
      published: true,
      totalEvaluated: leaderboard.length,
      leaderboard
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body; // 'publish' | 'unpublish'

    const shouldPublish = action === 'publish';
    const settings = setResultsPublished(shouldPublish);

    return NextResponse.json({
      success: true,
      message: shouldPublish 
        ? '🏆 Results successfully PUBLISHED! Teams can now view their final scores & leaderboard ranks.' 
        : '🔒 Results UNPUBLISHED and locked.',
      published: settings.results_published,
      phase: settings.hackathon_phase
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
