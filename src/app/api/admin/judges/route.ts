import { NextResponse } from 'next/server';
import { readDb, writeDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';

export async function GET() {
  try {
    const db = readDb();
    ensureTeamRoundStatuses(db);

    const judges = db.judge_users || [];
    const assignments = db.judge_assignments || [];
    const teams = (db.teams || []).filter(t => !t.is_admin && !t.voided);

    const judgeProgress = judges.map(j => {
      const assigned = assignments.filter(a => a.judge_id === j.id);
      const labeled = assigned.filter(a => a.status === 'labeled');

      return {
        ...j,
        assigned_count: assigned.length,
        labeled_count: labeled.length,
        progress_pct: assigned.length ? Number(((labeled.length / assigned.length) * 100).toFixed(1)) : 0
      };
    });

    return NextResponse.json({
      success: true,
      judges: judgeProgress,
      assignments,
      total_teams: teams.length
    });
  } catch (error: any) {
    console.error('❌ GET /api/admin/judges error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;
    const db = readDb();
    ensureTeamRoundStatuses(db);

    if (!db.judge_users) db.judge_users = [];
    if (!db.judge_assignments) db.judge_assignments = [];

    if (action === 'create_judge') {
      const { name, email, domain_specialty = 'General' } = body;
      const judgeId = `judge_${String(db.judge_users.length + 1).padStart(2, '0')}`;

      const newJudge = {
        id: judgeId,
        name,
        email,
        password_hash: 'ae2b1fca515949e5d54fb22b8ed95575',
        role: 'judge' as const,
        domain_specialty,
        active: true,
        calibrated: false,
        created_at: new Date().toISOString()
      };
      db.judge_users.push(newJudge);

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'judge_created',
        details: `Created Judge user '${name}' (${email}) with specialty '${domain_specialty}'`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, judge: newJudge });
    }

    if (action === 'toggle_active') {
      const { judge_id } = body;
      const jObj = db.judge_users.find(j => j.id === judge_id);
      if (jObj) {
        jObj.active = !jObj.active;
        writeDb(db);
      }
      return NextResponse.json({ success: true, judge: jObj });
    }

    if (action === 'auto_distribute') {
      const activeJudges = db.judge_users.filter(j => j.active);
      if (!activeJudges.length) {
        return NextResponse.json({ success: false, error: 'No active judges available for distribution' }, { status: 400 });
      }

      const teams = (db.teams || []).filter(t => !t.is_admin && !t.voided);
      db.judge_assignments = []; // Reset assignments

      teams.forEach((t, idx) => {
        const assignedJudge = activeJudges[idx % activeJudges.length];
        db.judge_assignments.push({
          id: `asgn_${assignedJudge.id}_${t.id}`,
          judge_id: assignedJudge.id,
          judge_email: assignedJudge.email,
          team_id: t.id,
          assigned_at: new Date().toISOString(),
          status: 'pending'
        });
      });

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'assignment_changed',
        details: `Auto-distributed ${teams.length} teams evenly across ${activeJudges.length} active judges`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, message: `Distributed ${teams.length} teams across ${activeJudges.length} judges.` });
    }

    return NextResponse.json({ success: false, error: 'Unknown action parameter' }, { status: 400 });
  } catch (error: any) {
    console.error('❌ POST /api/admin/judges error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
