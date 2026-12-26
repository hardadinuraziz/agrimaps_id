import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from './auth-request.js';
import { PLATFORM_ROLES_KEY } from './platform-role.decorator.js';
import type { PlatformRole } from './platform-role.decorator.js';

const PLATFORM_ROLE_HIERARCHY: Record<PlatformRole, number> = {
  ANALYST: 0,
  BILLING_ADMIN: 1,
  ADMIN: 1,
  PLATFORM_SUPER_ADMIN: 2,
};

function hasPlatformRole(
  userRole: PlatformRole | undefined,
  requiredRoles: PlatformRole[],
): boolean {
  if (!userRole) return false;
  return requiredRoles.includes(userRole);
}

function canAccessPlatformRole(
  userRole: PlatformRole | undefined,
  requiredRole: PlatformRole,
): boolean {
  if (!userRole) return false;
  return (
    (PLATFORM_ROLE_HIERARCHY[userRole] ?? 0) >=
    PLATFORM_ROLE_HIERARCHY[requiredRole]
  );
}

@Injectable()
export class PlatformRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<PlatformRole[]>(
      PLATFORM_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userRole = request.user?.role as PlatformRole | undefined;

    if (!userRole) {
      throw new ForbiddenException('User not authenticated.');
    }

    // PLATFORM_SUPER_ADMIN satisfies any platform role requirement.
    if (userRole === 'PLATFORM_SUPER_ADMIN') {
      return true;
    }

    // BILLING_ADMIN can only satisfy BILLING_ADMIN requirements.
    const hasRequired = requiredRoles.some((r) =>
      canAccessPlatformRole(userRole, r),
    );

    if (!hasRequired) {
      throw new ForbiddenException(
        'You do not have the required platform role for this action.',
      );
    }

    return true;
  }
}

export { hasPlatformRole, canAccessPlatformRole };
