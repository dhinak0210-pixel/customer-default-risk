import { readDb } from './src/lib/jsonDb.js';

console.log('============================================================');
console.log('🔍 VERIFYING 70 PROBLEM STATEMENTS IN DATABASE');
console.log('============================================================\n');

const db = readDb();
const problems = db.problem_statements;

console.log(`• Total Problem Statements in DB: ${problems.length}`);

const categories = {};
problems.forEach((p, idx) => {
  categories[p.category] = (categories[p.category] || 0) + 1;
});

console.log('\n📊 Problem Statements Breakdown by Domain Category:');
Object.entries(categories).forEach(([cat, count]) => {
  console.log(`  - ${cat}: ${count} problems`);
});

console.log('\n📋 First 3 Problem Statements Preview:');
problems.slice(0, 3).forEach(p => {
  console.log(`\nID: ${p.id} | ${p.title}`);
  console.log(`Category: ${p.category}`);
  console.log(`Description:\n${p.description.substring(0, 150)}...`);
});

console.log('\n📋 Last 3 Problem Statements Preview:');
problems.slice(-3).forEach(p => {
  console.log(`\nID: ${p.id} | ${p.title}`);
  console.log(`Category: ${p.category}`);
  console.log(`Description:\n${p.description.substring(0, 150)}...`);
});

if (problems.length === 70) {
  console.log('\n============================================================');
  console.log('🎉 SUCCESS: All 70 exact Problem Statements populated!');
  console.log('============================================================\n');
} else {
  console.error(`❌ Expected 70 problems, found ${problems.length}`);
  process.exit(1);
}
