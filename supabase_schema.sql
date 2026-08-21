-- ============================================================
-- SUPABASE POSTGRESQL PRODUCTION MIGRATION SCHEMA
-- Hackathon Data-Analytics Platform (70 Teams + 3-Round AI Scoring)
-- ============================================================

-- 1. Teams Table
CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    team_name TEXT NOT NULL,
    leader_name TEXT NOT NULL,
    leader_email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT,
    leader_phone TEXT,
    auth_user_id UUID,
    problem_statement_id TEXT,
    submission_status TEXT DEFAULT 'none',
    final_score NUMERIC(5,2),
    rank INTEGER,
    is_admin BOOLEAN DEFAULT FALSE,
    voided BOOLEAN DEFAULT FALSE,
    void_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Problem Statements Table (Exclusive Locking)
CREATE TABLE IF NOT EXISTS problem_statements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    dataset_link TEXT,
    prize TEXT DEFAULT '₹35,000 / $420',
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'taken')),
    taken_by_team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
    disabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Team Members Table
CREATE TABLE IF NOT EXISTS team_members (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    member_name TEXT NOT NULL,
    role_in_team TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Round Submissions Table (Round 1, 2, 3)
CREATE TABLE IF NOT EXISTS round_submissions (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number IN (1, 2, 3)),
    title TEXT,
    description TEXT,
    completion_percent INTEGER,
    demo_link TEXT,
    github_url TEXT,
    attachments JSONB,
    submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Round Scores & Auto-Zero Status Table
CREATE TABLE IF NOT EXISTS round_status (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    round INTEGER NOT NULL CHECK (round IN (1, 2, 3)),
    status TEXT NOT NULL CHECK (status IN ('not_submitted', 'submitted', 'under_review', 'scored')),
    score NUMERIC(5,2),
    weight NUMERIC(3,2) NOT NULL,
    auto_zero BOOLEAN DEFAULT FALSE,
    scored_at TIMESTAMPTZ,
    UNIQUE(team_id, round)
);

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'sent',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Audit Log Table (Prompt 1 & 7)
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    action TEXT NOT NULL,
    performed_by TEXT NOT NULL,
    target_table TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexing for fast leaderboard querying and problem locking
CREATE INDEX IF NOT EXISTS idx_teams_final_score ON teams(final_score DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_problem_status ON problem_statements(status);
CREATE INDEX IF NOT EXISTS idx_round_status_team ON round_status(team_id, round);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(created_at DESC);

-- ============================================================
-- PROMPT 1 & 2: POSTGRES IMMUTABILITY TRIGGER (DEFENSE IN DEPTH)
-- Blocks admin/judge roles from modifying team submission tables directly
-- ============================================================

CREATE OR REPLACE FUNCTION prevent_non_team_tampering()
RETURNS TRIGGER AS $$
BEGIN
    -- Allow service role or team leader owning the row
    IF (current_setting('request.jwt.claims', true)::json->>'role' IN ('admin', 'judge')) THEN
        RAISE EXCEPTION 'Forbidden: Administrators and Judges are prohibited from modifying or tampering with team submission data directly.';
    END IF;

    -- Insert Audit Record
    INSERT INTO audit_logs (id, action, performed_by, target_table, target_id, details)
    VALUES (
        'audit_' || extract(epoch from now())::text,
        TG_OP,
        coalesce(current_setting('request.jwt.claims', true)::json->>'sub', 'system'),
        TG_TABLE_NAME,
        coalesce(OLD.id, NEW.id),
        'Table modified via ' || TG_OP
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to round_submissions and team_members
DROP TRIGGER IF EXISTS trg_protect_round_submissions ON round_submissions;
CREATE TRIGGER trg_protect_round_submissions
BEFORE UPDATE OR DELETE ON round_submissions
FOR EACH ROW EXECUTE FUNCTION prevent_non_team_tampering();

DROP TRIGGER IF EXISTS trg_protect_team_members ON team_members;
CREATE TRIGGER trg_protect_team_members
BEFORE UPDATE OR DELETE ON team_members
FOR EACH ROW EXECUTE FUNCTION prevent_non_team_tampering();

-- ============================================================
-- PROMPT 2 & 5: ROW-LEVEL SECURITY (RLS) & STORAGE HARDENING
-- ============================================================
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE round_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Team RLS: Teams can only read & write their own team rows
CREATE POLICY team_leader_isolation ON teams
    FOR ALL USING (auth_user_id = auth.uid() OR current_setting('request.jwt.claims', true)::json->>'role' = 'admin');

CREATE POLICY team_submissions_isolation ON round_submissions
    FOR ALL USING (
        team_id IN (SELECT id FROM teams WHERE auth_user_id = auth.uid()) 
        OR current_setting('request.jwt.claims', true)::json->>'role' IN ('admin', 'judge')
    );

-- Storage bucket policy: {team_id}/... isolation
-- (Run in Supabase Storage Dashboard / SQL Editor)
-- storage.objects policy: ALLOW READ for own team_id folder or admin; ALLOW WRITE for own team_id folder only.

