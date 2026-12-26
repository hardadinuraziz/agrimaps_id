import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { PlatformAuthorizationService } from './platform-authorization.service.js';
import type { AuthenticatedRequest } from './auth-request.js';
import type { PlatformRole } from './platform-role.decorator.js';

@Injectable()
export class AdministratorBootstrapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly platformAuth: PlatformAuthorizationService,
  ) {}

  async isBootstrapped(): Promise<boolean> {
    const count = await this.platformAuth.getSuperAdminCount();
    return count > 0;
  }

  async bootstrapSuperAdmin(input: {
    email: string;
    password: string;
    name?: string;
  }) {
    const alreadyBootstrapped = await this.isBootstrapped();
    if (alreadyBootstrapped) {
      throw new BadRequestException(
        'Platform is already bootstrapped. A Super Administrator already exists.',
      );
    }

    if (!input.password || input.password.length < 12) {
      throw new BadRequestException(
        'Super Administrator password must be at least 12 characters.',
      );
    }

    const existing = await this.prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (existing) {
      throw new BadRequestException('User with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: input.email.trim().toLowerCase(),
        name: input.name?.trim() ?? null,
        role: 'PLATFORM_SUPER_ADMIN',
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    await this.prisma.administratorAuditLog.create({
      data: {
        actorId: user.id,
        action: 'SUPER_ADMIN_BOOTSTRAP',
        entityType: 'User',
        entityId: user.id,
        newValues: { role: 'PLATFORM_SUPER_ADMIN', email: user.email },
      },
    });

    return {
      user,
      message:
        'Platform bootstrapped. The first Super Administrator has been created. Safely store the credentials.',
    };
  }

  async suspendAdministrator(
    actorId: string,
    targetUserId: string,
    suspend: boolean,
  ) {
    await this.platformAuth.assertCanManageAdministrator(actorId, targetUserId);

    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw new NotFoundException('User not found.');

    // Protect the last active Super Admin
    if (
      target.role === 'PLATFORM_SUPER_ADMIN' &&
      suspend
    ) {
      const superAdminCount = await this.platformAuth.getSuperAdminCount();
      if (superAdminCount <= 1) {
        throw new ForbiddenException(
          'Cannot suspend the last active Platform Super Administrator.',
        );
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: {
        role: suspend ? 'PLATFORM_SUPER_ADMIN' : target.role,
      },
      select: { id: true, email: true, name: true, role: true },
    });

    // Actually, we need a separate "isActive" flag. Since User model doesn't have one,
    // we suspend by changing role to a suspended equivalent or we track via sessions.
    // For now, we revoke all sessions for the user to effectively suspend them.
    if (suspend) {
      await this.prisma.administratorSession.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await this.prisma.administratorAuditLog.create({
      data: {
        actorId,
        action: suspend ? 'ADMIN_SUSPENDED' : 'ADMIN_REACTIVATED',
        entityType: 'User',
        entityId: targetUserId,
        oldValues: { role: target.role },
        newValues: { role: updated.role, suspended: suspend },
      },
    });

    return updated;
  }

  async changeAdministratorRole(
    actorId: string,
    targetUserId: string,
    newRole: PlatformRole,
  ) {
    await this.platformAuth.assertCanManageAdministrator(actorId, targetUserId);

    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw new NotFoundException('User not found.');

    // Prevent demoting the last Super Admin
    if (
      target.role === 'PLATFORM_SUPER_ADMIN' &&
      newRole !== 'PLATFORM_SUPER_ADMIN'
    ) {
      const superAdminCount = await this.platformAuth.getSuperAdminCount();
      if (superAdminCount <= 1) {
        throw new ForbiddenException(
          'Cannot change the role of the last Platform Super Administrator.',
        );
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
      select: { id: true, email: true, name: true, role: true },
    });

    await this.prisma.administratorAuditLog.create({
      data: {
        actorId,
        action: 'ADMIN_ROLE_CHANGED',
        entityType: 'User',
        entityId: targetUserId,
        oldValues: { role: target.role },
        newValues: { role: newRole },
      },
    });

    return updated;
  }
}
