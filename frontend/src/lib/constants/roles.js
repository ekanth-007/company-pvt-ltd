/**
 * Role identifiers defined in PRD.md.
 * Frontend uses these strictly for UX navigation/visibility; backend enforces authorization.
 */
export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  SALES_MANAGER: 'SALES_MANAGER',
  PROJECT_MANAGER: 'PROJECT_MANAGER',
  DEVELOPER: 'DEVELOPER',
  EMPLOYEE: 'EMPLOYEE',
  CLIENT: 'CLIENT',
});

export const PORTALS = Object.freeze({
  PUBLIC: 'PUBLIC',
  ADMIN: 'ADMIN',
  EMPLOYEE: 'EMPLOYEE',
  CLIENT: 'CLIENT',
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.SALES_MANAGER]: 'Sales Manager',
  [ROLES.PROJECT_MANAGER]: 'Project Manager',
  [ROLES.DEVELOPER]: 'Developer',
  [ROLES.EMPLOYEE]: 'Employee',
  [ROLES.CLIENT]: 'Client',
});
