import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { PlatformAuthorizationService } from './platform-authorization.service.js';

@Injectable()
export class AdministratorSessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly platformAuth: PlatformAuthorizationService,
  ) {}

  async createSession(input: {
    userId: string;
    token: string;
    expiresInSeconds?: number;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const expiresAt = new Date(
      Date.now() + (input.expiresInSeconds ?? 15 * 60) * 1000,
    );

    return this.prisma.administratorSession.create({
      data: {
        userId: input.userId,
        token: input.token,
        expiresAt,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      },
      select: {
        id: true,
        token: true,
        expiresAt: true,
        createdAt: true,
      },
    });
  }

  async listSessions(userId: string, actorId: string) {
    await this.platformAuth.requireAccess(
      { user: { sub: actorId, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.admins.read'],
    );

    return this.prisma.administratorSession.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        token: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async revokeSession(sessionId: string, actorId: string) {
    const session = await this.prisma.administratorSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException('Session not found.');

    await this.platformAuth.requireAccess(
      { user: { sub: actorId, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.security.manage'],
    );

    return this.prisma.administratorSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllSessions(userId: string, actorId: string) {
    await this.platformAuth.requireAccess(
      { user: { sub: actorId, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.security.manage'],
    );

    return this.prisma.administratorSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async validateSession(token: string) {
    const session = await this.prisma.administratorSession.findUnique({
      where: { token },
      include: { user: { select: { id: true, email: true, role: true } } },
    });
    if (!session) return null;
    if (session.revokedAt) return null;
    if (session.expiresAt < new Date()) return null;
    return session.user;
  }

  async getLoginHistory(userId: string, actorId: string) {
    await this.platformAuth.requireAccess(
      { user: { sub: actorId, email: '', role: 'ADMIN' as any } } as any,
      undefined,
      ['platform.security.read'],
    );

    return this.prisma.administratorSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        token: true,
        expiresAt: true,
        revokedAt: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async generateToken(): Promise<string> {
    return crypto.randomBytes(32).toString('hex');
  }
}
