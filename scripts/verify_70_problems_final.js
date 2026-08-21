const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

async function verify() {
  console.log('🔍 Starting 70 Problem Statements Verification Audit...');

  // 1. Verify JSON DB
  const dbPath = path.join(__dirname, '../data/db.json');
  if (!fs.existsSync(dbPath)) {
    console.error('❌ JSON DB file not found at data/db.json!');
  } else {
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    console.log(`✅ JSON DB Problem Statements count: ${db.problem_statements.length}`);
    if (db.problem_statements.length === 70) {
      console.log('   -> SUCCESS: Local JSON DB has exactly 70 problem statements.');
    } else {
      console.error(`   -> WARNING: Local JSON DB has ${db.problem_statements.length} problem statements (expected 70).`);
    }
  }

  // 2. Verify Supabase REST API
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/problem_statements?select=id,title,category,status`, {
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`
        }
      });
      if (res.ok) {
        const rows = await res.json();
        console.log(`✅ Supabase PostgreSQL Problem Statements count: ${rows.length}`);
        if (rows.length === 70) {
          console.log('   -> SUCCESS: Supabase PostgreSQL has exactly 70 problem statements.');
        } else {
          console.error(`   -> WARNING: Supabase PostgreSQL has ${rows.length} rows.`);
        }
      } else {
        console.error(`❌ Supabase query error ${res.status}:`, await res.text());
      }
    } catch (e) {
      console.error('❌ Supabase fetch exception:', e.message);
    }
  }

  // 3. Verify Next.js Server Endpoint
  try {
    const res = await fetch('http://localhost:3000/api/problems');
    if (res.ok) {
      const data = await res.json();
      console.log(`✅ Next.js API /api/problems returned: ${data.problems ? data.problems.length : 0} statements.`);
    } else {
      console.warn(`⚠️ Next.js server not running on http://localhost:3000 (status ${res.status}).`);
    }
  } catch (e) {
    console.log('ℹ️ Next.js local server test skipped (server offline or non-blocking).');
  }

  console.log('🎉 Verification Audit Finished!');
}

verify().catch(console.error);
