import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from './permission.service.js';
import type { PlatformRole } from './platform-role.decorator.js';
import type { AuthenticatedRequest } from './auth-request.js';

export const ROLE_HIERARCHY: Record<PlatformRole, number> = {
  PLATFORM_SUPER_ADMIN: 2,
  ADMIN: 1,
  BILLING_ADMIN: 1,
  ANALYST: 0,
};

@Injectable()
export class PlatformAuthorizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService,
  ) {}

  async getUserPermissions(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) throw new NotFoundException('User not found.');

    const rolePermissions = await this.permissionService.getPermissionsForRole(
      user.role as PlatformRole,
    );

    const dbRolePerms = await this.prisma.rolePermission.findMany({
      where: { role: user.role as PlatformRole },
      select: { permission: { select: { key: true } } },
    });
    const dbKeys = dbRolePerms.map((rp: any) => rp.permission.key);

    return [...new Set([...rolePermissions, ...dbKeys])];
  }

  async canAccess(
    userId: string,
    requiredRole?: PlatformRole,
    requiredPermissions?: string[],
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) return false;

    const userRole = user.role as PlatformRole;

    if (requiredRole) {
      if (userRole === 'PLATFORM_SUPER_ADMIN') {
        // Super admin satisfies any role requirement
      } else if (
        (ROLE_HIERARCHY[userRole] ?? 0) <
        (ROLE_HIERARCHY[requiredRole] ?? 0)
      ) {
        return false;
      }
    }

    if (requiredPermissions?.length) {
      const permissions = await this.getUserPermissions(userId);
      const granted = new Set(permissions);
      if (requiredPermissions.some((p) => !granted.has(p))) {
        return false;
      }
    }

    return true;
  }

  async requireAccess(
    request: AuthenticatedRequest,
    requiredRole?: PlatformRole,
    requiredPermissions?: string[],
  ) {
    const userId = request.user?.sub;
    if (!userId) {
      throw new ForbiddenException('User not authenticated.');
    }

    const allowed = await this.canAccess(userId, requiredRole, requiredPermissions);
    if (!allowed) {
      throw new ForbiddenException(
        'You do not have the required access for this action.',
      );
    }

    return true;
  }

  async assertCanManageAdministrator(
    actorId: string,
    targetUserId: string,
  ) {
    const actor = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { role: true },
    });
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { role: true },
    });

    if (!actor || !target) {
      throw new NotFoundException('User not found.');
    }

    const actorRole = actor.role as PlatformRole;
    const targetRole = target.role as PlatformRole;

    // Super admin can manage anyone
    if (actorRole === 'PLATFORM_SUPER_ADMIN') return;

    // ADMIN cannot manage PLATFORM_SUPER_ADMIN
    if (targetRole === 'PLATFORM_SUPER_ADMIN') {
      throw new ForbiddenException(
        'Cannot manage a Platform Super Administrator account.',
      );
    }

    // ADMIN and BILLING_ADMIN can manage each other but not super admin
    if (
      actorRole === targetRole
    ) {
      // BILLING_ADMIN cannot suspend another BILLING_ADMIN without SUPER_ADMIN
      if (actorRole === 'BILLING_ADMIN' && targetRole === 'BILLING_ADMIN') {
        throw new ForbiddenException(
          'Cannot manage another Billing Administrator account.',
        );
      }
    }

    // Prevent self-suspension
    if (actorId === targetUserId) {
      throw new ForbiddenException('Cannot manage your own account.');
    }
  }

  async getSuperAdminCount(): Promise<number> {
    return this.prisma.user.count({
      where: { role: 'PLATFORM_SUPER_ADMIN' },
    });
  }
}
