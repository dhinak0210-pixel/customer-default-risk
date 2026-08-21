const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');
const raw = fs.readFileSync(DB_PATH, 'utf8');
const db = JSON.parse(raw);

if (!db.settings) {
  db.settings = {
    hackathon_phase: 'Submission Open',
    start_date: '2026-08-15T08:00:00+05:30',
    current_round: 1,
    results_published: false
  };
}

db.settings.round_1_open = db.settings.round_1_open ?? true;
db.settings.round_1_open_at = db.settings.round_1_open_at || '2026-08-15T08:00:00+05:30';
db.settings.round_1_close_at = db.settings.round_1_close_at || '2026-08-15T12:00:00+05:30';
db.settings.round_1_weight = db.settings.round_1_weight || 0.20;

db.settings.round_2_open = db.settings.round_2_open ?? false;
db.settings.round_2_open_at = db.settings.round_2_open_at || '2026-08-15T18:00:00+05:30';
db.settings.round_2_close_at = db.settings.round_2_close_at || '2026-08-15T22:00:00+05:30';
db.settings.round_2_weight = db.settings.round_2_weight || 0.30;

db.settings.round_3_open = db.settings.round_3_open ?? false;
db.settings.round_3_open_at = db.settings.round_3_open_at || '2026-08-16T06:00:00+05:30';
db.settings.round_3_close_at = db.settings.round_3_close_at || '2026-08-16T08:00:00+05:30';
db.settings.round_3_weight = db.settings.round_3_weight || 0.50;

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
console.log('✅ Default schedule timestamps successfully seeded into db.json!');
