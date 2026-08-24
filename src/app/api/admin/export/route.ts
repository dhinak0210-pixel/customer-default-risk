import { NextRequest, NextResponse } from 'next/server';
import { readDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';
import { generateSubmissionsPdfBuffer, ExportTeamData } from '@/lib/pdfExport';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const exportType = searchParams.get('type') || 'submissions';
    const format = (searchParams.get('format') || 'csv').toLowerCase();

    const db = readDb();
    ensureTeamRoundStatuses(db);

    const activeTeams = db.teams.filter(t => !t.is_admin);

    if (exportType === 'results') {
      activeTeams.sort((a, b) => {
        if (a.voided) return 1;
        if (b.voided) return -1;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return a.rank - b.rank;
      });
    }

    // Map unified export team dataset
    const exportData: ExportTeamData[] = activeTeams.map(t => {
      const problem = db.problem_statements.find(p => p.id === t.problem_statement_id);
      const sub = db.project_submissions.find(s => s.team_id === t.id);
      const r1 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 1);
      const r2 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 2);
      const r3 = db.round_status.find(rs => rs.team_id === t.id && rs.round === 3);
      const analysis = db.analysis_results.find(a => a.team_id === t.id);

      return {
        id: t.id,
        team_name: t.team_name,
        leader_name: t.leader_name,
        leader_email: t.leader_email,
        final_score: t.final_score,
        rank: t.rank,
        voided: t.voided,
        void_reason: t.void_reason,
        problem_title: problem?.title || 'Unassigned',
        problem_category: problem?.category || 'General',
        r1_score: r1 ? (r1.auto_zero ? '0 (Auto-Zero)' : (r1.score ?? 'N/A')) : 'N/A',
        r2_score: r2 ? (r2.auto_zero ? '0 (Auto-Zero)' : (r2.score ?? 'N/A')) : 'N/A',
        r3_score: r3 ? (r3.auto_zero ? '0 (Auto-Zero)' : (r3.score ?? 'N/A')) : 'N/A',
        r1_status: r1?.status || 'not_submitted',
        r2_status: r2?.status || 'not_submitted',
        r3_status: r3?.status || 'not_submitted',
        demo_link: sub?.demo_link || '',
        github_url: sub?.github_url || '',
        submitted_at: sub?.submitted_at || 'N/A',
        anomaly_flags: analysis?.anomaly_flags_json || []
      };
    });

    // Handle PDF Format Export
    if (format === 'pdf') {
      const title = exportType === 'results' 
        ? 'Hackathon Official Leaderboard & Results' 
        : 'Hackathon Project Submissions & Evaluation Report';

      const pdfBuffer = await generateSubmissionsPdfBuffer(exportData, title);

      return new NextResponse(pdfBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="hackathon_${exportType}_${Date.now()}.pdf"`
        }
      });
    }

    // Default: CSV Format Export
    if (exportType === 'results') {
      const headers = ['Rank', 'Status', 'Team Name', 'Leader Name', 'Leader Email', 'Problem Title', 'Category', 'Final Score', 'Round 1 (20%)', 'Round 2 (30%)', 'Round 3 (50%)', 'Anomaly Flags'];
      const rows = exportData.map(t => [
        t.voided ? 'VOIDED' : (t.rank ? `#${t.rank}` : 'N/A'),
        t.voided ? `Voided (${t.void_reason || 'N/A'})` : 'Active',
        `"${(t.team_name || '').replace(/"/g, '""')}"`,
        `"${(t.leader_name || '').replace(/"/g, '""')}"`,
        `"${(t.leader_email || '').replace(/"/g, '""')}"`,
        `"${(t.problem_title || 'None').replace(/"/g, '""')}"`,
        `"${(t.problem_category || 'General').replace(/"/g, '""')}"`,
        t.final_score !== null ? t.final_score : 'N/A',
        t.r1_score,
        t.r2_score,
        t.r3_score,
        `"${(t.anomaly_flags || []).join('; ').replace(/"/g, '""')}"`
      ].join(','));

      const csvContent = [headers.join(','), ...rows].join('\n');
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="hackathon_final_results_${Date.now()}.csv"`
        }
      });
    }

    // Submissions CSV
    const headers = ['Team ID', 'Team Name', 'Leader Name', 'Leader Email', 'Problem Title', 'Category', 'Round 1 Status', 'Round 2 Status', 'Round 3 Status', 'Final Score', 'Rank', 'Demo Link', 'GitHub URL', 'Submitted At'];
    const rows = exportData.map(t => [
      t.id,
      `"${(t.team_name || '').replace(/"/g, '""')}"`,
      `"${(t.leader_name || '').replace(/"/g, '""')}"`,
      `"${(t.leader_email || '').replace(/"/g, '""')}"`,
      `"${(t.problem_title || 'Unassigned').replace(/"/g, '""')}"`,
      `"${(t.problem_category || 'General').replace(/"/g, '""')}"`,
      t.r1_status,
      t.r2_status,
      t.r3_status,
      t.final_score !== null ? t.final_score : 'N/A',
      t.rank !== null ? `#${t.rank}` : 'N/A',
      `"${(t.demo_link || '').replace(/"/g, '""')}"`,
      `"${(t.github_url || '').replace(/"/g, '""')}"`,
      t.submitted_at
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="hackathon_submissions_${Date.now()}.csv"`
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error generating export.' }, { status: 500 });
  }
}
