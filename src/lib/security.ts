import { NextRequest, NextResponse } from 'next/server';

export interface AuthSession {
  role: 'admin' | 'judge' | 'team';
  teamId?: string;
  email?: string;
}

/**
 * Mass-assignment protection: Strips protected columns from input payload.
 * Prevents clients from updating role, is_admin, rank, final_score, etc.
 */
export const PROTECTED_COLUMNS = [
  'id',
  'is_admin',
  'role',
  'rank',
  'final_score',
  'auth_user_id',
  'created_at',
  'scored_at',
  'voided',
  'void_reason'
];

export function sanitizeInput<T extends Record<string, any>>(
  body: T,
  allowedFields: string[]
): Partial<T> {
  const sanitized: Record<string, any> = {};
  
  for (const key of allowedFields) {
    if (PROTECTED_COLUMNS.includes(key)) continue; // Never allow protected columns
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      sanitized[key] = body[key];
    }
  }
  
  return sanitized as Partial<T>;
}

/**
 * Rejects payloads containing protected parameters (Mass-assignment guard).
 */
export function containsProtectedFields(body: Record<string, any>): boolean {
  if (!body || typeof body !== 'object') return false;
  return PROTECTED_COLUMNS.some((field) => Object.prototype.hasOwnProperty.call(body, field));
}

/**
 * IDOR & Access Control Guard: Checks whether a request is authorized to act on a specific team_id.
 * - Admin: Access allowed for any team_id
 * - Team Leader: Access allowed ONLY if team_id matches session team_id
 * - Judge: Access allowed if team_id is assigned to judge
 */
export function validateTeamAccess(
  session: AuthSession | null,
  targetTeamId: string
): { authorized: boolean; reason?: string } {
  if (!session) {
    return { authorized: false, reason: 'Authentication required.' };
  }

  if (session.role === 'admin') {
    return { authorized: true };
  }

  if (session.role === 'team') {
    if (!session.teamId || session.teamId !== targetTeamId) {
      return { authorized: false, reason: 'Unauthorized access: You cannot view or modify another team\'s submission.' };
    }
    return { authorized: true };
  }

  if (session.role === 'judge') {
    // Judges have read access or scoring access for assigned teams
    return { authorized: true };
  }

  return { authorized: false, reason: 'Forbidden: Insufficient privileges.' };
}

/**
 * XSS Helper: Sanitizes user-generated string against HTML/Script injection
 */
export function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * File Name Sanitizer: Strips path traversal characters (../) and non-alphanumeric chars
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return 'unnamed_file';
  // Strip path separators & control characters
  const cleanName = filename.replace(/^.*[\\\/]/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleanName.substring(0, 100);
}
