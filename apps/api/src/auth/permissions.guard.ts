import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from './auth-request.js';
import { PERMISSIONS_KEY, type Permission } from './permission.decorator.js';
import { PermissionService } from './permission.service.js';

type PermissionRequirement =
  | Permission[]
  | { mode: 'any' | 'all'; permissions: Permission[] };

function normalizeRequirement(
  raw: unknown,
): { mode: 'any' | 'all'; permissions: Permission[] } {
  if (Array.isArray(raw)) {
    return { mode: 'all', permissions: raw as Permission[] };
  }
  const req = raw as { mode?: 'any' | 'all'; permissions?: Permission[] };
  return {
    mode: req.mode ?? 'all',
    permissions: req.permissions ?? [],
  };
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const raw = this.reflector.get<unknown>(
      PERMISSIONS_KEY,
      context.getHandler(),
    );
    if (!raw) {
      return true;
    }

    const { mode, permissions } = normalizeRequirement(raw);
    if (!permissions.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user?.sub;
    if (!userId) {
      throw new ForbiddenException('User not authenticated.');
    }

    const hasPermissions = await this.permissionService.hasPermissions(
      userId,
      permissions,
      mode,
    );

    if (!hasPermissions) {
      throw new ForbiddenException(
        'You do not have the required permissions for this action.',
      );
    }

    return true;
  }
}
