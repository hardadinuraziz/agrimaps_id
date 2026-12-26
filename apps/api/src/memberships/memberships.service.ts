import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

export type MembershipRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type AssignableMembershipRole = Exclude<MembershipRole, 'OWNER'>;

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
  ) {}

  async listMemberships(organizationId: string, requesterId: string) {
    await this.access.requireMembership(organizationId, requesterId);
    return this.prisma.membership.findMany({
      where: { organizationId },
      include: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createMembership(input: {
    organizationId: string;
    requesterId: string;
    userId: string;
    role?: AssignableMembershipRole;
  }) {
    const requester = await this.access.requireRole(
      input.organizationId,
      input.requesterId,
      ['OWNER', 'ADMIN'],
    );
    const role = input.role ?? 'MEMBER';
    if (role === 'ADMIN' && requester.role !== 'OWNER') {
      throw new ForbiddenException('Only the organization owner can assign the admin role.');
    }
    const existing = await this.prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: input.organizationId,
          userId: input.userId,
        },
      },
    });
    if (
      existing?.role === 'OWNER' ||
      (existing?.role === 'ADMIN' && requester.role !== 'OWNER')
    ) {
      throw new ForbiddenException('You do not have permission to change this member.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.prisma.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: input.organizationId,
          userId: input.userId,
        },
      },
      create: {
        organization: { connect: { id: input.organizationId } },
        user: { connect: { id: input.userId } },
        role,
      },
      update: { role },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
  }

  async updateRole(
    organizationId: string,
    requesterId: string,
    userId: string,
    role: AssignableMembershipRole,
  ) {
    const requester = await this.access.requireRole(organizationId, requesterId, [
      'OWNER',
      'ADMIN',
    ]);
    const target = await this.access.requireMembership(organizationId, userId);
    if (
      target.role === 'OWNER' ||
      (role === 'ADMIN' && requester.role !== 'OWNER')
    ) {
      throw new ForbiddenException('You do not have permission to assign this role.');
    }

    return this.prisma.membership.update({
      where: { organizationId_userId: { organizationId, userId } },
      data: { role },
    });
  }

  async removeMembership(
    organizationId: string,
    requesterId: string,
    userId: string,
  ) {
    const requester = await this.access.requireRole(organizationId, requesterId, [
      'OWNER',
      'ADMIN',
    ]);
    const target = await this.access.requireMembership(organizationId, userId);
    if (target.role === 'OWNER' || (target.role === 'ADMIN' && requester.role !== 'OWNER')) {
      throw new ForbiddenException('You do not have permission to remove this member.');
    }

    return this.prisma.membership.delete({
      where: { organizationId_userId: { organizationId, userId } },
    });
  }

  listForUser(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }
}
