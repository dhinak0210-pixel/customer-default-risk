import { readDb, writeDb, Team } from './jsonDb';
import crypto from 'crypto';

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'hackathon_secret_salt_2026').digest('hex');
}

export function registerTeam(data: {
  team_name: string;
  leader_name: string;
  leader_email: string;
  password: string;
  leader_phone?: string;
  phone?: string;
}): { success: boolean; team?: Team; error?: string } {
  const db = readDb();
  
  if (!data.password || data.password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters long.' };
  }

  const existingName = db.teams.find(t => t.team_name.toLowerCase() === data.team_name.trim().toLowerCase());
  if (existingName) {
    return { success: false, error: 'Team Name is already used. Please choose another unique Team Name.' };
  }

  const existingEmail = db.teams.find(t => t.leader_email.toLowerCase() === data.leader_email.trim().toLowerCase());
  if (existingEmail) {
    return { success: false, error: 'Team Leader Email is already registered.' };
  }

  const auth_user_id = `auth_${Math.random().toString(36).substring(2, 11)}`;
  const phoneVal = data.leader_phone || data.phone || '';

  const newTeam: Team = {
    id: `team_${Math.random().toString(36).substring(2, 9)}`,
    team_name: data.team_name.trim(),
    leader_name: data.leader_name.trim(),
    leader_email: data.leader_email.trim().toLowerCase(),
    password_hash: hashPassword(data.password),
    phone: phoneVal,
    leader_phone: phoneVal,
    auth_user_id,
    problem_statement_id: null,
    submission_status: 'none',
    final_score: null,
    rank: null,
    is_admin: false,
    created_at: new Date().toISOString()
  };

  db.teams.push(newTeam);
  writeDb(db);

  return { success: true, team: newTeam };
}

export function lookupTeam(data: {
  team_name: string;
  leader_email: string;
}): { success: boolean; team?: Team; error?: string } {
  const db = readDb();
  const teamNameInput = (data.team_name || '').trim().toLowerCase();
  const leaderEmailInput = (data.leader_email || '').trim().toLowerCase();

  const team = db.teams.find(t => 
    (t.team_name.toLowerCase() === teamNameInput || (t.is_admin && leaderEmailInput === 'dhina7250@gmail.com')) && 
    t.leader_email.toLowerCase() === leaderEmailInput
  );

  if (!team) {
    return { success: false, error: 'No team found with that name and leader email.' };
  }

  return { success: true, team };
}

export function loginTeam(data: {
  team_name: string;
  leader_email: string;
  password: string;
}): { success: boolean; team?: Team; error?: string } {
  const db = readDb();
  const teamNameInput = (data.team_name || '').trim().toLowerCase();
  const leaderEmailInput = (data.leader_email || '').trim().toLowerCase();
  const hash = hashPassword(data.password);

  let team = db.teams.find(t => 
    t.leader_email.toLowerCase() === leaderEmailInput &&
    t.password_hash === hash
  );

  if (!team) {
    team = db.teams.find(t => 
      t.team_name.toLowerCase() === teamNameInput && 
      t.leader_email.toLowerCase() === leaderEmailInput &&
      t.password_hash === hash
    );
  }

  if (!team) {
    return { success: false, error: 'Invalid Team Leader Email or Password.' };
  }

  if (team.voided) {
    return { success: false, error: `Team account is voided. Reason: ${team.void_reason || 'Excluded by administration'}` };
  }

  return { success: true, team };
}

// Multi-Team Problem Statement Lock Engine (Max 4 Teams / Statement)
export function lockProblemStatement(teamId: string, problemId: string): { success: boolean; error?: string; problem?: any; teamsCount?: number; maxCapacity?: number } {
  const db = readDb();

  const team = db.teams.find(t => t.id === teamId);
  if (!team) {
    return { success: false, error: 'Team not found.' };
  }

  // Check if team already selected a problem statement and submitted
  if (team.problem_statement_id && (team.submission_status === 'submitted' || team.submission_status === 'evaluated')) {
    return { success: false, error: 'Your team has already submitted your project. Problem selection is locked.' };
  }

  const problem = db.problem_statements.find(p => p.id === problemId);
  if (!problem) {
    return { success: false, error: 'Problem statement not found.' };
  }

  const MAX_CAPACITY_PER_PROBLEM = 4;
  const currentTeamsLocked = db.teams.filter(t => t.problem_statement_id === problemId && t.id !== teamId).length;

  if (currentTeamsLocked >= MAX_CAPACITY_PER_PROBLEM) {
    return { success: false, error: `This problem statement has reached its maximum capacity of ${MAX_CAPACITY_PER_PROBLEM} teams.` };
  }

  // Release previous problem statement if team was holding one
  if (team.problem_statement_id && team.problem_statement_id !== problemId) {
    const prevProblem = db.problem_statements.find(p => p.id === team.problem_statement_id);
    if (prevProblem) {
      const prevTeamsCount = db.teams.filter(t => t.problem_statement_id === prevProblem.id && t.id !== teamId).length;
      if (prevTeamsCount < MAX_CAPACITY_PER_PROBLEM) {
        prevProblem.status = 'open';
      }
    }
  }

  // Assign problem statement to this team
  team.problem_statement_id = problemId;

  // Recalculate assigned teams count
  const newTeamsCount = db.teams.filter(t => t.problem_statement_id === problemId).length;
  if (newTeamsCount >= MAX_CAPACITY_PER_PROBLEM) {
    problem.status = 'taken';
  } else {
    problem.status = 'open';
  }

  writeDb(db);

  return { 
    success: true, 
    problem, 
    teamsCount: newTeamsCount, 
    maxCapacity: MAX_CAPACITY_PER_PROBLEM 
  };
}
