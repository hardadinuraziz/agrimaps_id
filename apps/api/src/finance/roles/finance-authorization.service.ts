import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import type { FinanceRole } from './finance-role.constants.js';

export interface AssignFinanceRoleDto {
  userId: string;
  financeEntityId: string;
  role: FinanceRole;
  organizationId?: string;
}

@Injectable()
export class FinanceAuthorizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async assignRole(dto: AssignFinanceRoleDto, assignedBy: string) {
    const financeEntity = await this.prisma.financeEntity.findUnique({
      where: { id: dto.financeEntityId },
    });

    if (!financeEntity) {
      throw new NotFoundException('Finance entity not found.');
    }

    if (financeEntity.scope === 'ORGANIZATION' && financeEntity.organizationId) {
      await this.organizationAccess.requireRole(
        financeEntity.organizationId,
        assignedBy,
        ['OWNER', 'ADMIN'],
      );
    } else if (financeEntity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: assignedBy } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform finance role assignment requires ADMIN role.');
      }
    }

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const existing = await this.prisma.financeRoleAssignment.findUnique({
      where: {
        userId_financeEntityId: {
          userId: dto.userId,
          financeEntityId: dto.financeEntityId,
        },
      },
    });

    if (existing) {
      return this.prisma.financeRoleAssignment.update({
        where: {
          userId_financeEntityId: {
            userId: dto.userId,
            financeEntityId: dto.financeEntityId,
          },
        },
        data: {
          role: dto.role,
          updatedAt: new Date(),
        },
      });
    }

    return this.prisma.financeRoleAssignment.create({
      data: {
        userId: dto.userId,
        financeEntityId: dto.financeEntityId,
        role: dto.role,
      },
    });
  }

  async getUserRole(userId: string, financeEntityId: string): Promise<FinanceRole | null> {
    const assignment = await this.prisma.financeRoleAssignment.findUnique({
      where: {
        userId_financeEntityId: {
          userId,
          financeEntityId,
        },
      },
    });

    return (assignment?.role as FinanceRole) ?? null;
  }

  async requireFinanceRole(
    userId: string,
    financeEntityId: string,
    allowedRoles: FinanceRole[],
  ) {
    const role = await this.getUserRole(userId, financeEntityId);

    if (!role || !allowedRoles.includes(role)) {
      throw new ForbiddenException(
        'You do not have the required finance role for this action.',
      );
    }

    return role;
  }

  async requireMinRole(
    userId: string,
    financeEntityId: string,
    minRole: FinanceRole,
  ) {
    const role = await this.getUserRole(userId, financeEntityId);

    if (!role) {
      throw new ForbiddenException(
        'You do not have a finance role for this entity.',
      );
    }

    const hierarchy = {
      FINANCE_STAFF: 1,
      FINANCE_MANAGER: 2,
      CFO: 3,
      AUDITOR: 4,
    } as const;

    if (hierarchy[role] < hierarchy[minRole]) {
      throw new ForbiddenException(
        `Insufficient finance role. Required: ${minRole}, have: ${role}`,
      );
    }

    return role;
  }

  async listAssignments(financeEntityId: string) {
    return this.prisma.financeRoleAssignment.findMany({
      where: { financeEntityId },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    });
  }

  async removeRole(userId: string, financeEntityId: string, removedBy: string) {
    const financeEntity = await this.prisma.financeEntity.findUnique({
      where: { id: financeEntityId },
    });

    if (!financeEntity) {
      throw new NotFoundException('Finance entity not found.');
    }

    if (financeEntity.scope === 'ORGANIZATION' && financeEntity.organizationId) {
      await this.organizationAccess.requireRole(
        financeEntity.organizationId,
        removedBy,
        ['OWNER', 'ADMIN'],
      );
    } else if (financeEntity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: removedBy } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform finance role removal requires ADMIN role.');
      }
    }

    return this.prisma.financeRoleAssignment.delete({
      where: {
        userId_financeEntityId: {
          userId,
          financeEntityId,
        },
      },
    });
  }
}
