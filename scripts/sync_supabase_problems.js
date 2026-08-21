const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

async function syncProblems() {
  console.log('🔄 Starting 70 Problem Statements Sync to Supabase & Local JSON DB via REST...');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error('❌ Supabase credentials missing from .env.local!');
    process.exit(1);
  }

  // Read parsed problem statements (Top 20)
  const parsed20Path = path.join(__dirname, '../data/problems_20_parsed.json');
  const parsed70Path = path.join(__dirname, '../data/problems_70_parsed.json');
  const targetPath = fs.existsSync(parsed20Path) ? parsed20Path : parsed70Path;
  const problems = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));

  // 0. Cleanup obsolete records in Supabase PostgreSQL
  try {
    const validIds = problems.map(p => p.id);
    const deleteRes = await fetch(`${supabaseUrl}/rest/v1/problem_statements?id=not.in.(${validIds.join(',')})`, {
      method: 'DELETE',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`
      }
    });
    if (deleteRes.ok) {
      console.log('🧹 Cleaned up obsolete problem statements in Supabase.');
    }
  } catch (e) {
    console.warn('⚠️ Supabase cleanup notice:', e.message);
  }

  // 1. Sync to Supabase PostgreSQL using REST API Upsert
  const supabasePayload = problems.map(p => ({
    id: p.id,
    title: p.title,
    category: p.category,
    description: p.description,
    dataset_link: p.dataset_link,
    prize: p.prize,
    status: 'open'
  }));

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/problem_statements`, {
      method: 'POST',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(supabasePayload)
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`❌ Supabase REST API returned ${res.status}:`, errText);
    } else {
      console.log(`✅ Successfully synced ${problems.length} problem statements to Supabase PostgreSQL!`);
    }
  } catch (err) {
    console.error('❌ Failed to reach Supabase REST endpoint:', err.message);
  }

  // 2. Sync to Local JSON DB (data/db.json)
  const dbPath = path.join(__dirname, '../data/db.json');
  let dbData = { problem_statements: [], teams: [] };

  if (fs.existsSync(dbPath)) {
    try {
      dbData = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    } catch (e) {}
  }

  dbData.problem_statements = problems.map(p => {
    const existing = (dbData.problem_statements || []).find(e => e.id === p.id);
    return {
      id: p.id,
      title: p.title,
      category: p.category,
      description: p.description,
      dataset_link: p.dataset_link,
      prize: p.prize,
      status: existing ? existing.status : 'open',
      taken_by_team_id: existing ? existing.taken_by_team_id : null,
      difficulty: p.difficulty,
      business_context: p.business_context,
      challenge: p.challenge,
      deliverables: p.deliverables,
      stack: p.stack,
      evaluation_rubric: p.evaluation_rubric,
      created_at: existing ? existing.created_at : new Date().toISOString()
    };
  });

  fs.writeFileSync(dbPath, JSON.stringify(dbData, null, 2), 'utf-8');
  console.log(`✅ Successfully updated local JSON DB with ${problems.length} enriched problem statements!`);
}

syncProblems().catch(console.error);
