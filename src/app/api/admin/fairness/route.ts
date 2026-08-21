import { NextResponse } from 'next/server';
import { readDb, writeDb, ensureTeamRoundStatuses } from '@/lib/jsonDb';
import {
  calculateFullFairnessReport,
  suggestOptimalWeights
} from '../../../../../lib/judge/fairnessMetrics';

export async function GET(request: Request) {
  try {
    const db = readDb();
    ensureTeamRoundStatuses(db);

    const { searchParams } = new URL(request.url);
    const sampleFilter = searchParams.get('sample') || 'all'; // 'all', 'human_labeled', 'anomalies', 'random_20'

    const teams = (db.teams || []).filter(t => !t.is_admin && !t.voided);
    const humanScores = db.human_scores || [];
    const analysisResults = db.analysis_results || [];
    const roundStatuses = db.round_status || [];

    let pairedData = teams.map(team => {
      const hScoreObj = humanScores.find(h => h.team_id === team.id);
      const aResultObj = analysisResults.find(a => a.team_id === team.id);

      const r1 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 1);
      const r2 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 2);
      const r3 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 3);

      const r1Score = (r1 && r1.score !== null) ? Number(r1.score) : 70;
      const r2Score = (r2 && r2.score !== null) ? Number(r2.score) : 70;
      const r3Score = (r3 && r3.score !== null) ? Number(r3.score) : 70;

      const agentFinal = aResultObj ? Number(aResultObj.final_score) : Number((0.20 * r1Score + 0.30 * r2Score + 0.50 * r3Score).toFixed(2));
      const humanFinal = hScoreObj ? Number(hScoreObj.human_final) : agentFinal;
      const difference = Number((agentFinal - humanFinal).toFixed(2));

      return {
        team_id: team.id,
        team_name: team.team_name,
        leader_email: team.leader_email,
        human_final: humanFinal,
        agent_final: agentFinal,
        difference: difference,
        abs_difference: Math.abs(difference),
        needs_review: Math.abs(difference) > 15,
        is_override: hScoreObj?.is_final || false,
        r1_agent: r1Score,
        r2_agent: r2Score,
        r3_agent: r3Score,
        r1_human: hScoreObj?.r1_human || Math.round(humanFinal * 0.9),
        r2_human: hScoreObj?.r2_human || Math.round(humanFinal * 0.95),
        r3_human: hScoreObj?.r3_human || Math.round(humanFinal * 1.05),
        problem_title: aResultObj?.problem_title || 'Data Analytics Challenge',
        confidence: Math.abs(difference) <= 5 ? 'High' : (Math.abs(difference) <= 15 ? 'Medium' : 'Low')
      };
    });

    // Sample Filtering
    if (sampleFilter === 'anomalies') {
      pairedData = pairedData.filter(p => p.needs_review);
    } else if (sampleFilter === 'random_20') {
      pairedData = pairedData.slice(0, 20);
    } else if (sampleFilter === 'human_labeled') {
      pairedData = pairedData.filter(p => p.human_final !== null);
    }

    const report = calculateFullFairnessReport(pairedData);

    return NextResponse.json({
      success: true,
      sample_filter: sampleFilter,
      report,
      teams: pairedData,
      persona_prompts: db.persona_prompts || [],
      appeals: db.team_appeals || [],
      audit_logs: db.fairness_audit_logs || [],
      settings: db.settings || {}
    });
  } catch (error: any) {
    console.error('❌ GET /api/admin/fairness error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;
    const db = readDb();
    ensureTeamRoundStatuses(db);

    if (action === 'resimulate') {
      const { r1_weight = 20, r2_weight = 30, r3_weight = 50 } = body;
      const w1 = r1_weight / 100;
      const w2 = r2_weight / 100;
      const w3 = r3_weight / 100;

      const teams = (db.teams || []).filter(t => !t.is_admin && !t.voided);
      const humanScores = db.human_scores || [];
      const roundStatuses = db.round_status || [];

      const resimulatedTeams = teams.map(team => {
        const hScoreObj = humanScores.find(h => h.team_id === team.id);
        const r1 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 1);
        const r2 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 2);
        const r3 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 3);

        const r1Score = (r1 && r1.score !== null) ? Number(r1.score) : 70;
        const r2Score = (r2 && r2.score !== null) ? Number(r2.score) : 70;
        const r3Score = (r3 && r3.score !== null) ? Number(r3.score) : 70;

        const simAgentFinal = Number((w1 * r1Score + w2 * r2Score + w3 * r3Score).toFixed(2));
        const humanFinal = hScoreObj ? Number(hScoreObj.human_final) : simAgentFinal;
        const diff = Number((simAgentFinal - humanFinal).toFixed(2));

        return {
          team_id: team.id,
          human_final: humanFinal,
          agent_final: simAgentFinal,
          difference: diff,
          r1: r1Score,
          r2: r2Score,
          r3: r3Score
        };
      });

      const report = calculateFullFairnessReport(resimulatedTeams);
      return NextResponse.json({ success: true, resimulated_weights: { r1_weight, r2_weight, r3_weight }, report });
    }

    if (action === 'suggest_weights') {
      const teams = (db.teams || []).filter(t => !t.is_admin && !t.voided);
      const humanScores = db.human_scores || [];
      const roundStatuses = db.round_status || [];

      const pairs = teams.map(team => {
        const hScoreObj = humanScores.find(h => h.team_id === team.id);
        const r1 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 1);
        const r2 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 2);
        const r3 = roundStatuses.find(rs => rs.team_id === team.id && rs.round === 3);

        return {
          r1: r1?.score || 70,
          r2: r2?.score || 70,
          r3: r3?.score || 70,
          human_final: hScoreObj ? Number(hScoreObj.human_final) : 70
        };
      });

      const suggestions = suggestOptimalWeights(pairs);
      return NextResponse.json({ success: true, suggestions });
    }

    if (action === 'save_weights') {
      const { r1_weight, r2_weight, r3_weight, sub_dimension_weights } = body;
      if (!db.settings) db.settings = { hackathon_phase: 'Submission Open' };

      db.settings.round_1_weight = (r1_weight || 20) / 100;
      db.settings.round_2_weight = (r2_weight || 30) / 100;
      db.settings.round_3_weight = (r3_weight || 50) / 100;
      if (sub_dimension_weights) db.settings.sub_dimension_weights = sub_dimension_weights;

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'weight_change',
        details: `Updated Round Weights to R1: ${r1_weight}%, R2: ${r2_weight}%, R3: ${r3_weight}%`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, message: 'Weights saved successfully.' });
    }

    if (action === 'save_persona') {
      const { agent_id, prompt_text } = body;
      const promptObj = (db.persona_prompts || []).find(p => p.agent_id === agent_id);
      if (promptObj) {
        promptObj.prompt_text = prompt_text;
        promptObj.version = (promptObj.version || 1) + 1;
        promptObj.updated_at = new Date().toISOString();
      }

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'prompt_change',
        details: `Updated System Prompt for agent '${agent_id}' (Version v${promptObj?.version || 1})`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, persona_prompts: db.persona_prompts });
    }

    if (action === 'human_override') {
      const { team_id, is_override, human_score } = body;
      const hObj = (db.human_scores || []).find(h => h.team_id === team_id);
      if (hObj) {
        hObj.is_final = is_override;
        if (human_score !== undefined) hObj.human_final = Number(human_score);
        hObj.updated_at = new Date().toISOString();
      }

      const teamObj = (db.teams || []).find(t => t.id === team_id);
      if (teamObj && is_override) {
        teamObj.final_score = hObj ? hObj.human_final : teamObj.final_score;
      }

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'human_override',
        details: `Set Human Score Override for team '${team_id}' to ${hObj?.human_final || human_score} (Active: ${is_override})`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, message: 'Human override updated.' });
    }

    if (action === 'resolve_appeal') {
      const { appeal_id, status, new_score, admin_notes } = body;
      const appealObj = (db.team_appeals || []).find(a => a.id === appeal_id);
      if (appealObj) {
        appealObj.status = status;
        if (new_score !== undefined) appealObj.new_human_score = Number(new_score);
        if (admin_notes) appealObj.admin_notes = admin_notes;
        appealObj.resolved_at = new Date().toISOString();

        if (status === 'resolved' && new_score !== undefined) {
          const teamObj = (db.teams || []).find(t => t.id === appealObj.team_id);
          if (teamObj) teamObj.final_score = Number(new_score);
        }
      }

      if (!db.fairness_audit_logs) db.fairness_audit_logs = [];
      db.fairness_audit_logs.unshift({
        id: `log_${Date.now()}`,
        action_type: 'appeal_resolved',
        details: `Resolved appeal '${appeal_id}' with status '${status}' and score ${new_score}`,
        performed_by: 'Platform Admin',
        timestamp: new Date().toISOString()
      });

      writeDb(db);
      return NextResponse.json({ success: true, message: 'Appeal resolved.' });
    }

    return NextResponse.json({ success: false, error: 'Unknown action parameter' }, { status: 400 });
  } catch (error: any) {
    console.error('❌ POST /api/admin/fairness error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
