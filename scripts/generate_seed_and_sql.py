import json

def generate():
    with open('/home/dhina/hackthon/data/problems_20_parsed.json') as f:
        problems = json.load(f)

    # 1. Generate src/lib/seed.ts
    seed_ts_content = """import { readDb, writeDb, ProblemStatement } from './jsonDb';

export const SEED_PROBLEMS = """ + json.dumps(problems, indent=2) + """;

export function seedDatabase() {
  const db = readDb();
  const problems: ProblemStatement[] = SEED_PROBLEMS.map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    description: p.description,
    dataset_link: p.dataset_link,
    prize: p.prize,
    status: 'open',
    taken_by_team_id: null,
    difficulty: p.difficulty as any,
    business_context: p.business_context,
    challenge: p.challenge,
    deliverables: p.deliverables,
    stack: p.stack,
    evaluation_rubric: p.evaluation_rubric,
    created_at: new Date().toISOString()
  }));

  db.problem_statements = problems;
  writeDb(db);
  console.log(`Seeded ${problems.length} problem statements successfully into JSON DB!`);
}
"""

    with open('/home/dhina/hackthon/src/lib/seed.ts', 'w') as f:
        f.write(seed_ts_content)

    print("Updated src/lib/seed.ts with 20 problem statements!")

    # 2. Generate seed_problems_70.sql
    sql_statements = []
    sql_statements.append("""-- ============================================================
-- SEED SCRIPT: 20 Exclusive Data Analytics Problem Statements (Capacity: 4 Teams Each = 80 Slots)
-- Run this block in your Supabase SQL Editor.
-- ============================================================

-- 1. Ensure Admin User in public.teams
INSERT INTO public.teams (id, team_name, leader_name, leader_email, is_admin, submission_status)
VALUES ('00000000-0000-0000-0000-000000000001', 'Hackathon Admin', 'Platform Administrator', 'dhina7250@gmail.com', true, 'none')
ON CONFLICT (id) 
DO UPDATE SET is_admin = true, leader_email = 'dhina7250@gmail.com';

-- 2. Clear & Insert 20 Exact Problem Statements
TRUNCATE TABLE public.problem_statements CASCADE;

INSERT INTO public.problem_statements (id, title, category, description, dataset_link, status) VALUES
""")

    values_list = []
    for p in problems:
        title_escaped = p['title'].replace("'", "''")
        category_escaped = p['category'].replace("'", "''")
        desc_escaped = p['description'].replace("'", "''")
        ds_escaped = p['dataset_link'].replace("'", "''")

        values_list.append(f"('{p['id']}', '{title_escaped}', '{category_escaped}', '{desc_escaped}', '{ds_escaped}', 'open')")

    sql_statements.append(",\n\n".join(values_list))

    sql_statements.append(""";

ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  dataset_link = EXCLUDED.dataset_link,
  status = 'open';
""")

    with open('/home/dhina/hackthon/seed_problems_70.sql', 'w') as f:
        f.write("\n".join(sql_statements))

    print("Updated seed_problems_70.sql with 20 problem statements!")

if __name__ == '__main__':
    generate()
