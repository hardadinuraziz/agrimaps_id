export type FinanceRole = 'FINANCE_STAFF' | 'FINANCE_MANAGER' | 'CFO' | 'AUDITOR';

export const FINANCE_ROLES: FinanceRole[] = [
  'FINANCE_STAFF',
  'FINANCE_MANAGER',
  'CFO',
  'AUDITOR',
];

export const FINANCE_ROLE_HIERARCHY: Record<FinanceRole, number> = {
  FINANCE_STAFF: 1,
  FINANCE_MANAGER: 2,
  CFO: 3,
  AUDITOR: 4,
};

export function hasFinanceRole(
  userRole: FinanceRole | undefined,
  requiredRoles: FinanceRole[],
): boolean {
  if (!userRole) return false;
  return requiredRoles.includes(userRole);
}

export function canAccessFinanceRole(
  userRole: FinanceRole | undefined,
  requiredRole: FinanceRole,
): boolean {
  if (!userRole) return false;
  return FINANCE_ROLE_HIERARCHY[userRole] >= FINANCE_ROLE_HIERARCHY[requiredRole];
}
