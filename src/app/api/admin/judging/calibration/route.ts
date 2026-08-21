import { NextResponse } from 'next/server';
import { readDb, writeDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';
import { kendallTau, pearsonCorrelation } from '../../../../../../lib/judge/fairnessMetrics';

export async function GET(request: Request) {
  try {
    const db = readDb();
    ensureTeamRoundStatuses(db);

    const { searchParams } = new URL(request.url);
    const judgeEmail = searchParams.get('email') || 'judge.sarah@hackathon.org';

    const judge = (db.judge_users || []).find(j => j.email === judgeEmail) || db.judge_users?.[0];
    const goldBenchmarks = db.gold_benchmarks || [];
    const submissions = (db.calibration_submissions || []).filter(c => c.judge_id === judge?.id);

    const benchmarkList = goldBenchmarks.map(g => {
      const sub = submissions.find(s => s.gold_team_id === g.id);
      return {
        ...g,
        judge_submitted: Boolean(sub),
        judge_score: sub ? sub.judge_score : null,
        r1_judge: sub ? sub.r1_score : null,
        r2_judge: sub ? sub.r2_score : null,
        r3_judge: sub ? sub.r3_score : null,
        difference: sub ? Number((sub.judge_score - g.gold_score).toFixed(2)) : null
      };
    });

    const submittedCount = benchmarkList.filter(b => b.judge_submitted).length;
    let agreementScore = 0;
    let calibratedStatus = judge?.calibrated || false;

    if (submittedCount >= goldBenchmarks.length) {
      const goldScores = benchmarkList.map(b => b.gold_score);
      const judgeScores = benchmarkList.map(b => b.judge_score || 0);
      agreementScore = pearsonCorrelation(goldScores, judgeScores);
      if (agreementScore >= 0.75) calibratedStatus = true;
    }

    return NextResponse.json({
      success: true,
      judge: {
        id: judge?.id,
        name: judge?.name,
        email: judge?.email,
        calibrated: calibratedStatus
      },
      benchmarks: benchmarkList,
      total_benchmarks: goldBenchmarks.length,
      submitted_benchmarks: submittedCount,
      agreement_correlation: agreementScore
    });
  } catch (error: any) {
    console.error('❌ GET /api/admin/judging/calibration error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { judge_email = 'judge.sarah@hackathon.org', gold_team_id, r1_score, r2_score, r3_score } = body;

    const db = readDb();
    ensureTeamRoundStatuses(db);

    const judge = (db.judge_users || []).find(j => j.email === judge_email);
    const judgeFinal = Number((0.20 * r1_score + 0.30 * r2_score + 0.50 * r3_score).toFixed(2));

    if (!db.calibration_submissions) db.calibration_submissions = [];
    const existingIdx = db.calibration_submissions.findIndex(c => c.gold_team_id === gold_team_id && c.judge_id === judge?.id);

    const calSub = {
      id: `cal_${judge?.id}_${gold_team_id}`,
      judge_id: judge?.id || 'judge_02',
      gold_team_id,
      judge_score: judgeFinal,
      r1_score: Number(r1_score),
      r2_score: Number(r2_score),
      r3_score: Number(r3_score),
      submitted_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      db.calibration_submissions[existingIdx] = calSub;
    } else {
      db.calibration_submissions.push(calSub);
    }

    // Check if judge has completed all calibration benchmarks
    const goldBenchmarks = db.gold_benchmarks || [];
    const judgeSubs = db.calibration_submissions.filter(c => c.judge_id === judge?.id);

    if (judgeSubs.length >= goldBenchmarks.length && judge) {
      const goldScores = goldBenchmarks.map(g => g.gold_score);
      const judgeScores = goldBenchmarks.map(g => {
        const sub = judgeSubs.find(s => s.gold_team_id === g.id);
        return sub ? sub.judge_score : 0;
      });

      const correlation = pearsonCorrelation(goldScores, judgeScores);
      if (correlation >= 0.70) {
        judge.calibrated = true;
      }
    }

    writeDb(db);
    return NextResponse.json({ success: true, calibration_submission: calSub, calibrated: judge?.calibrated || false });
  } catch (error: any) {
    console.error('❌ POST /api/admin/judging/calibration error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
