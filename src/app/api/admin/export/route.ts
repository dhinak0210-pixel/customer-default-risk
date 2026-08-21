import { NextRequest, NextResponse } from 'next/server';
import { readDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const exportType = searchParams.get('type') || 'submissions';

    const db = readDb();
    ensureTeamRoundStatuses(db);

    const activeTeams = db.teams.filter(t => !t.is_admin);

    if (exportType === 'results') {
      // Leaderboard Results Export
      activeTeams.sort((a, b) => {
        if (a.voided) return 1;
        if (b.voided) return -1;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return a.rank - b.rank;
      });

      const headers = ['Rank', 'Status', 'Team Name', 'Leader Name', 'Leader Email', 'Problem Title', 'Category', 'Final Score', 'Round 1 (20%)', 'Round 2 (30%)', 'Round 3 (50%)', 'Anomaly Flags'];
      const rows = activeTeams.map(t => {
        const problem = db.problem_statements.find(p => p.id === t.problem_statement_id);
        const r1 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 1);
        const r2 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 2);
        const r3 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 3);
        const analysis = db.analysis_results.find(a => a.team_id === t.id);

        const r1Str = r1 ? (r1.auto_zero ? '0 (Auto-Zero)' : (r1.score ?? 'N/A')) : '0';
        const r2Str = r2 ? (r2.auto_zero ? '0 (Auto-Zero)' : (r2.score ?? 'N/A')) : '0';
        const r3Str = r3 ? (r3.auto_zero ? '0 (Auto-Zero)' : (r3.score ?? 'N/A')) : '0';
        const flags = analysis?.anomaly_flags_json ? analysis.anomaly_flags_json.join('; ') : 'None';

        return [
          t.voided ? 'VOIDED' : (t.rank ? `#${t.rank}` : 'N/A'),
          t.voided ? `Voided (${t.void_reason || 'N/A'})` : 'Active',
          `"${(t.team_name || '').replace(/"/g, '""')}"`,
          `"${(t.leader_name || '').replace(/"/g, '""')}"`,
          `"${(t.leader_email || '').replace(/"/g, '""')}"`,
          `"${(problem?.title || 'None').replace(/"/g, '""')}"`,
          `"${(problem?.category || 'General').replace(/"/g, '""')}"`,
          t.final_score !== null ? t.final_score : 'N/A',
          r1Str,
          r2Str,
          r3Str,
          `"${flags.replace(/"/g, '""')}"`
        ].join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="hackathon_final_results_${Date.now()}.csv"`
        }
      });
    }

    // Default: Submissions Export
    headers_sub: {
      const headers = ['Team ID', 'Team Name', 'Leader Name', 'Leader Email', 'Problem Title', 'Category', 'Round 1 Status', 'Round 2 Status', 'Round 3 Status', 'Final Score', 'Rank', 'Demo Link', 'GitHub URL', 'Submitted At'];
      const rows = activeTeams.map(t => {
        const problem = db.problem_statements.find(p => p.id === t.problem_statement_id);
        const sub = db.project_submissions.find(s => s.team_id === t.id);
        const r1 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 1);
        const r2 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 2);
        const r3 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 3);

        return [
          t.id,
          `"${(t.team_name || '').replace(/"/g, '""')}"`,
          `"${(t.leader_name || '').replace(/"/g, '""')}"`,
          `"${(t.leader_email || '').replace(/"/g, '""')}"`,
          `"${(problem?.title || 'Unassigned').replace(/"/g, '""')}"`,
          `"${(problem?.category || 'General').replace(/"/g, '""')}"`,
          r1?.status || 'not_submitted',
          r2?.status || 'not_submitted',
          r3?.status || 'not_submitted',
          t.final_score !== null ? t.final_score : 'N/A',
          t.rank !== null ? `#${t.rank}` : 'N/A',
          `"${(sub?.demo_link || '').replace(/"/g, '""')}"`,
          `"${(sub?.github_url || '').replace(/"/g, '""')}"`,
          sub?.submitted_at || 'N/A'
        ].join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="hackathon_submissions_${Date.now()}.csv"`
        }
      });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error generating export.' }, { status: 500 });
  }
}
