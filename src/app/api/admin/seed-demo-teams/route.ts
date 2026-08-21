import { NextResponse } from 'next/server';
import { readDb, writeDb, Team, ProjectSubmission } from '@/lib/jsonDb';
import { registerTeam, lockProblemStatement } from '@/lib/auth';

export async function POST() {
  try {
    const db = readDb();

    const sampleTeamsData = [
      {
        team_name: 'Quantum Analytics',
        leader_name: 'Elena Rostova',
        leader_email: 'elena@quantum-analytics.io',
        title: 'Quantum Demand: Multi-SKU Inventory & Supply Chain Optimizer',
        desc: 'Built a spatial-temporal forecasting model using Prophet + Transformer architecture to predict demand spikes across 500 retail SKUs. Reduced stockout probability by 34%.',
        demo: 'https://quantum-demand-demo.vercel.app',
        repo: 'https://github.com/quantum-analytics/demand-forecast-ai'
      },
      {
        team_name: 'CyberSentinel AI',
        leader_name: 'David Chen',
        leader_email: 'david@cybersentinel.ai',
        title: 'FraudGuard: Millisecond Credit Card Anomaly Detection Pipeline',
        desc: 'Implemented an isolation forest + autoencoder neural network for real-time transaction monitoring. Processed 10,000 TPS with sub-15ms inference latency and 99.4% precision.',
        demo: 'https://fraudguard-sentinel.streamlit.app',
        repo: 'https://github.com/cybersentinel/fraudguard-pipeline'
      },
      {
        team_name: 'BioHealth Predict',
        leader_name: 'Priya Sharma',
        leader_email: 'priya@biohealth.org',
        title: 'PulseRisk: 30-Day Hospital Readmission Risk Calculator',
        desc: 'Trained a LightGBM classifier on 50,000 anonymized EHR patient records. Integrated SHAP explainability values to surface key clinical risk factors directly to attending physicians.',
        demo: 'https://pulserisk-health.hf.space',
        repo: 'https://github.com/biohealth/pulserisk-ehr'
      }
    ];

    let createdCount = 0;

    for (const sample of sampleTeamsData) {
      const existing = db.teams.find(t => t.team_name === sample.team_name);
      if (existing) continue;

      const reg = registerTeam({
        team_name: sample.team_name,
        leader_name: sample.leader_name,
        leader_email: sample.leader_email,
        password: 'demopassword123'
      });

      if (reg.success && reg.team) {
        // Lock an open problem
        const dbFresh = readDb();
        const openProb = dbFresh.problem_statements.find(p => p.status === 'open');
        if (openProb) {
          lockProblemStatement(reg.team.id, openProb.id);
        }

        // Add Submission
        const dbUpdated = readDb();
        const submission: ProjectSubmission = {
          id: `sub_demo_${Math.random().toString(36).substring(2, 7)}`,
          team_id: reg.team.id,
          title: sample.title,
          description: sample.desc,
          demo_link: sample.demo,
          github_url: sample.repo,
          photos: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71'],
          submitted_at: new Date().toISOString()
        };

        dbUpdated.project_submissions.push(submission);
        const tObj = dbUpdated.teams.find(t => t.id === reg.team!.id);
        if (tObj) tObj.submission_status = 'submitted';
        writeDb(dbUpdated);
        createdCount++;
      }
    }

    return NextResponse.json({ success: true, created_count: createdCount });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
