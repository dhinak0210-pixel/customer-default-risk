/**
 * Role-Based Access Control (RBAC) Security Helper
 * Enforces role restrictions for admins, judges, and team leaders.
 */

export const ROLES = {
  ADMIN: 'admin',
  JUDGE: 'judge',
  TEAM_LEADER: 'team_leader'
};

// Paths allowed for Judge Role ONLY
const JUDGE_ALLOWED_PATHS = [
  '/admin/judging/label',
  '/admin/judging/instructions',
  '/admin/judging/calibration',
  '/api/admin/judging/label',
  '/api/admin/judging/calibration'
];

export function canAccessPath(role, path) {
  if (role === ROLES.ADMIN) return true; // Admins have full access

  if (role === ROLES.JUDGE) {
    return JUDGE_ALLOWED_PATHS.some(allowed => path.startsWith(allowed));
  }

  if (role === ROLES.TEAM_LEADER) {
    return path.startsWith('/team') || path.startsWith('/api/team') || path.startsWith('/showcase');
  }

  return false;
}

export function validateRole(userRole, allowedRoles = []) {
  if (!userRole) return false;
  if (userRole === ROLES.ADMIN) return true;
  return allowedRoles.includes(userRole);
}
