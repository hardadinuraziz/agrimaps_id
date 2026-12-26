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
import { PERMISSIONS_KEY } from './permission.decorator.js';
import type { Permission } from './permission.decorator.js';
import { PermissionService } from './permission.service.js';

type PermissionRequirement =
  | Permission[]
  | { mode: 'any' | 'all'; permissions: Permission[] };

function normalizeRequirement(
  raw: unknown,
): { mode: 'any' | 'all'; permissions: Permission[] } | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return { mode: 'all', permissions: raw as Permission[] };
  }
  const req = raw as { mode?: 'any' | 'all'; permissions?: Permission[] };
  return { mode: req.mode ?? 'all', permissions: req.permissions ?? [] };
}

const PLATFORM_ROLE_HIERARCHY: Record<PlatformRole, number> = {
  PLATFORM_SUPER_ADMIN: 2,
  ADMIN: 1,
  BILLING_ADMIN: 1,
  ANALYST: 0,
};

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
export class PlatformPermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<PlatformRole[]>(
      PLATFORM_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const rawPermissions = this.reflector.get<unknown>(
      PERMISSIONS_KEY,
      context.getHandler(),
    );
    const permissions = normalizeRequirement(rawPermissions);

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userRole = request.user?.role as PlatformRole | undefined;
    const userId = request.user?.sub;

    if (!userRole || !userId) {
      throw new ForbiddenException('User not authenticated.');
    }

    // PLATFORM_SUPER_ADMIN satisfies any platform role requirement.
    if (userRole === 'PLATFORM_SUPER_ADMIN') {
      if (permissions && permissions.permissions.length > 0) {
        const hasPerms = await this.permissionService.hasPermissions(
          userId,
          permissions.permissions,
          permissions.mode,
        );
        if (!hasPerms) {
          throw new ForbiddenException(
            'You do not have the required permissions for this action.',
          );
        }
      }
      return true;
    }

    // Platform role check
    if (requiredRoles?.length) {
      const hasRole = requiredRoles.some((r) =>
        canAccessPlatformRole(userRole, r),
      );
      if (!hasRole) {
        throw new ForbiddenException(
          'You do not have the required platform role for this action.',
        );
      }
    }

    // Permission check
    if (permissions && permissions.permissions.length > 0) {
      const hasPerms = await this.permissionService.hasPermissions(
        userId,
        permissions.permissions,
        permissions.mode,
      );
      if (!hasPerms) {
        throw new ForbiddenException(
          'You do not have the required permissions for this action.',
        );
      }
    }

    return true;
  }
}
