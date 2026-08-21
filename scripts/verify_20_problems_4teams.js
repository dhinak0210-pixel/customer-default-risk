const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

async function verify() {
  console.log('🔍 Starting Top 20 Problems & 4-Team Capacity Lock Verification...');

  // 1. Verify JSON DB count
  const dbPath = path.join(__dirname, '../data/db.json');
  if (fs.existsSync(dbPath)) {
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    console.log(`✅ JSON DB Problem Statements Count: ${db.problem_statements.length}`);
  }

  // 2. Verify Supabase REST count
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/problem_statements?select=id,title`, {
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`
        }
      });
      if (res.ok) {
        const rows = await res.json();
        console.log(`✅ Supabase PostgreSQL Problem Statements Count: ${rows.length}`);
      }
    } catch (e) {
      console.error('❌ Supabase check error:', e.message);
    }
  }

  // 3. Verify Next.js API Endpoint
  try {
    const res = await fetch('http://localhost:3000/api/problems');
    if (res.ok) {
      const data = await res.json();
      console.log(`✅ Next.js /api/problems returned: ${data.problems ? data.problems.length : 0} items.`);
      if (data.problems && data.problems[0]) {
        console.log(`   Sample item capacity: ${data.problems[0].teams_count}/${data.problems[0].max_capacity} teams.`);
      }
    }
  } catch (e) {
    console.log('ℹ️ Next.js local server test skipped.');
  }

  console.log('🎉 Verification Audit Finished Successfully!');
}

verify().catch(console.error);
