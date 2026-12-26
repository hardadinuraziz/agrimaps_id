import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { PlatformAuthorizationService } from './platform-authorization.service.js';

@Injectable()
export class AdministratorInvitationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly platformAuth: PlatformAuthorizationService,
  ) {}

  async createInvitation(input: {
    email: string;
    role: string;
    organizationId?: string;
    invitedBy: string;
  }) {
    await this.platformAuth.requireAccess(
      { user: { sub: input.invitedBy, email: '', role: input.role as any } } as any,
      undefined,
      ['platform.admins.create'],
    );

    const existing = await this.prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (existing) {
      throw new BadRequestException('User with this email already exists.');
    }

    const existingInvitation = await this.prisma.administratorInvitation.findFirst({
      where: {
        email: input.email.toLowerCase(),
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (existingInvitation) {
      throw new BadRequestException(
        'An active invitation already exists for this email.',
      );
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await this.prisma.administratorInvitation.create({
      data: {
        email: input.email.trim().toLowerCase(),
        role: input.role,
        token,
        expiresAt,
        invitedBy: input.invitedBy,
        organizationId: input.organizationId ?? null,
      },
      select: {
        id: true,
        email: true,
        role: true,
        token: true,
        expiresAt: true,
        organizationId: true,
        createdAt: true,
      },
    });

    return invitation;
  }

  async listInvitations(invitedBy: string) {
    await this.platformAuth.requireAccess(
      { user: { sub: invitedBy, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.admins.read'],
    );

    return this.prisma.administratorInvitation.findMany({
      where: { invitedBy },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        organizationId: true,
        createdAt: true,
      },
    });
  }

  async acceptInvitation(token: string, input: {
    password: string;
    name: string;
  }) {
    const invitation = await this.prisma.administratorInvitation.findUnique({
      where: { token },
    });
    if (!invitation) {
      throw new NotFoundException('Invitation not found.');
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation has already been accepted.');
    }

    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired.');
    }

    if (!input.password || input.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters.');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: invitation.email },
    });
    if (existingUser) {
      throw new BadRequestException('User with this email already exists.');
    }

    const passwordHash = await require('bcryptjs').then((b: typeof import('bcryptjs')) => b.hash(input.password, 10));

    const user = await this.prisma.user.create({
      data: {
        email: invitation.email,
        name: input.name.trim(),
        role: invitation.role,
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

    await this.prisma.administratorInvitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    });

    await this.prisma.administratorAuditLog.create({
      data: {
        actorId: user.id,
        action: 'ADMIN_INVITATION_ACCEPTED',
        entityType: 'User',
        entityId: user.id,
        newValues: { role: invitation.role, email: user.email },
      },
    });

    return user;
  }

  async revokeInvitation(token: string, revokedBy: string) {
    await this.platformAuth.requireAccess(
      { user: { sub: revokedBy, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.admins.create'],
    );

    const invitation = await this.prisma.administratorInvitation.findUnique({
      where: { token },
    });
    if (!invitation) throw new NotFoundException('Invitation not found.');

    return this.prisma.administratorInvitation.delete({ where: { token } });
  }
}
