import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { MembershipRole } from '../memberships/memberships.service.js';

@Injectable()
export class OrganizationAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async requireMembership(organizationId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });

    if (!membership) {
      throw new NotFoundException('Organization not found.');
    }

    return membership as { role: MembershipRole; userId: string };
  }

  async requireRole(
    organizationId: string,
    userId: string,
    allowedRoles: MembershipRole[],
  ) {
    const membership = await this.requireMembership(organizationId, userId);
    if (!allowedRoles.includes(membership.role)) {
      throw new ForbiddenException('You do not have permission to manage this organization.');
    }
    return membership;
  }

  async getUserOrganization(userId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId },
      include: { organization: true },
    });
    if (!membership) return null;
    return membership.organization as { id: string; name: string };
  }
}
