import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

interface ParsedTeamInput {
  team_name: string;
  leader_name: string;
  leader_email: string;
  leader_phone?: string;
  password?: string;
  problem_statement_id?: string;
  members?: string[];
}

function hashPassword(password: string): string {
  const SALT = 'hackathon_secret_salt_2026';
  return crypto.createHash('sha256').update(password + SALT).digest('hex');
}

/**
 * Smart file text parser that handles CSV, TSV, JSON, TXT, DOCX/DOC, and PDF plain text buffers.
 */
function parseFileContent(text: string, fileName: string): ParsedTeamInput[] {
  const teams: ParsedTeamInput[] = [];

  // 1. Try JSON parsing
  if (text.trim().startsWith('[') || text.trim().startsWith('{')) {
    try {
      const json = JSON.parse(text);
      const items = Array.isArray(json) ? json : [json];
      for (const item of items) {
        if (item.team_name || item.leader_email || item.email || item.name) {
          teams.push({
            team_name: item.team_name || item.name || `Team_${Math.random().toString(36).substring(2, 7)}`,
            leader_name: item.leader_name || item.leader || item.name || 'Team Leader',
            leader_email: item.leader_email || item.email || item.leader_mail || '',
            leader_phone: item.leader_phone || item.phone || item.mobile || '',
            password: item.password || 'Hackathon2026!',
            problem_statement_id: item.problem_statement_id || item.problem_id || null,
            members: Array.isArray(item.members) ? item.members : (typeof item.members === 'string' ? item.members.split(',').map(m => m.trim()) : [])
          });
        }
      }
      if (teams.length > 0) return teams;
    } catch (e) {}
  }

  // 2. Line-by-line CSV / TSV / Text line parsing
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) return teams;

  let headers: string[] = [];
  const firstLine = lines[0].toLowerCase();
  
  // Detect header row if it contains column keywords
  if (firstLine.includes('team') || firstLine.includes('email') || firstLine.includes('leader') || firstLine.includes('name')) {
    const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.includes(',') ? ',' : (firstLine.includes(';') ? ';' : '|'));
    headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, ''));
    lines.shift(); // Remove header line
  }

  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

  for (const line of lines) {
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    const delimiter = line.includes('\t') ? '\t' : (line.includes(',') ? ',' : (line.includes(';') ? ';' : (line.includes('|') ? '|' : '')));
    
    if (delimiter && headers.length > 0) {
      const parts = line.split(delimiter).map(p => p.trim());
      const rowMap: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (parts[idx] !== undefined) rowMap[h] = parts[idx];
      });

      const email = rowMap.leader_email || rowMap.email || rowMap.leader_mail || (parts.find(p => emailRegex.test(p)) || '');
      const teamName = rowMap.team_name || rowMap.team || rowMap.name || parts[0] || '';
      const leaderName = rowMap.leader_name || rowMap.leader || rowMap.name || (email ? email.split('@')[0] : 'Leader');

      if (teamName || email) {
        teams.push({
          team_name: teamName || `Team_${email.split('@')[0]}`,
          leader_name: leaderName,
          leader_email: email || `team_${Math.random().toString(36).substring(2, 7)}@hackathon.org`,
          leader_phone: rowMap.phone || rowMap.leader_phone || rowMap.mobile || '',
          password: rowMap.password || 'Hackathon2026!',
          problem_statement_id: rowMap.problem_statement_id || rowMap.problem_id || null,
          members: rowMap.members ? rowMap.members.split(';').map(m => m.trim()) : []
        });
        continue;
      }
    }

    // Unstructured text / PDF / DOC / TXT matching via Regex
    const emailsInLine = line.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    if (emailsInLine.length > 0) {
      const email = emailsInLine[0];
      const lineWithoutEmail = line.replace(email, '').replace(/[:=,|;-]/g, ' ').trim();
      const parts = lineWithoutEmail.split(/\s{2,}|\t/).filter(Boolean);
      
      const teamName = parts[0] || `Team_${email.split('@')[0]}`;
      const leaderName = parts[1] || email.split('@')[0];

      teams.push({
        team_name: teamName,
        leader_name: leaderName,
        leader_email: email,
        leader_phone: '',
        password: 'Hackathon2026!',
        problem_statement_id: null,
        members: []
      });
    }
  }

  return teams;
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let parsedTeams: ParsedTeamInput[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
      }

      const buffer = await file.arrayBuffer();
      const text = Buffer.from(buffer).toString('utf-8');
      parsedTeams = parseFileContent(text, file.name);
    } else {
      const body = await request.json();
      if (Array.isArray(body.teams)) {
        parsedTeams = body.teams;
      } else if (body.text) {
        parsedTeams = parseFileContent(body.text, body.fileName || 'teams.txt');
      }
    }

    if (!Array.isArray(parsedTeams) || parsedTeams.length === 0) {
      return NextResponse.json({
        error: 'No valid teams could be extracted from the file. Please ensure the file contains team names and leader emails.'
      }, { status: 400 });
    }

    const db = readDb();
    const createdTeams: any[] = [];
    const skippedTeams: string[] = [];

    for (const tInput of parsedTeams) {
      const teamName = (tInput.team_name || 'Team').trim();
      const leaderEmail = (tInput.leader_email || '').trim().toLowerCase();
      const leaderName = (tInput.leader_name || teamName).trim();
      const password = tInput.password || 'Hackathon2026!';

      if (!leaderEmail) {
        skippedTeams.push(`${teamName} (Missing leader email)`);
        continue;
      }

      // Check duplicate by email or team_name
      const duplicate = db.teams.find(
        t => t.leader_email.toLowerCase() === leaderEmail || t.team_name.toLowerCase() === teamName.toLowerCase()
      );

      if (duplicate) {
        skippedTeams.push(`${teamName} (${leaderEmail} already registered)`);
        continue;
      }

      const teamId = `team_${Math.random().toString(36).substring(2, 9)}`;
      const authUserId = `auth_${Math.random().toString(36).substring(2, 9)}`;

      const newTeam = {
        id: teamId,
        team_name: teamName,
        leader_name: leaderName,
        leader_email: leaderEmail,
        password_hash: hashPassword(password),
        phone: tInput.leader_phone || '',
        leader_phone: tInput.leader_phone || '',
        auth_user_id: authUserId,
        problem_statement_id: tInput.problem_statement_id || null,
        submission_status: 'none' as const,
        final_score: null,
        rank: null,
        is_admin: false,
        created_at: new Date().toISOString()
      };

      db.teams.push(newTeam);

      // Add team members if provided
      if (Array.isArray(tInput.members) && tInput.members.length > 0) {
        tInput.members.forEach((mName, idx) => {
          if (mName && mName.trim()) {
            db.team_members.push({
              id: `tm_${teamId}_${idx + 1}`,
              team_id: teamId,
              member_name: mName.trim(),
              role_in_team: idx === 0 ? 'Team Leader' : 'Developer',
              created_at: new Date().toISOString()
            });
          }
        });
      }

      createdTeams.push({
        id: teamId,
        team_name: teamName,
        leader_name: leaderName,
        leader_email: leaderEmail,
        temp_password: password
      });
    }

    writeDb(db);

    return NextResponse.json({
      success: true,
      message: `Successfully provisioned ${createdTeams.length} team(s) from uploaded file!`,
      imported_count: createdTeams.length,
      skipped_count: skippedTeams.length,
      imported_teams: createdTeams,
      skipped_teams: skippedTeams
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'File import failed' }, { status: 500 });
  }
}
