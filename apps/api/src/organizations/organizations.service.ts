import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from './organization-access.service.js';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
  ) {}

  async create(input: {
    name: string;
    slug?: string;
    description?: string;
    ownerId: string;
  }) {
    const slug = (input.slug ?? input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    try {
      return await this.prisma.organization.create({
        data: {
          name: input.name.trim(),
          slug,
          description: input.description?.trim(),
          owner: { connect: { id: input.ownerId } },
          members: {
            create: {
              user: { connect: { id: input.ownerId } },
              role: 'OWNER',
            },
          },
        },
        include: { members: true },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An organization with this slug already exists.');
      }
      throw error;
    }
  }

  findAll(userId: string) {
    return this.prisma.organization.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: true,
        subscription: {
          select: {
            plan: true,
            status: true,
            amount: true,
            currency: true,
            areaHectares: true,
            currentPeriodEnd: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    await this.access.requireMembership(id, userId);
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        members: true,
        subscription: {
          select: {
            plan: true,
            status: true,
            amount: true,
            currency: true,
            areaHectares: true,
            currentPeriodEnd: true,
          },
        },
      },
    });
    if (!organization) {
      throw new NotFoundException(`Organization with id ${id} not found`);
    }
    return organization;
  }

  async update(
    id: string,
    userId: string,
    input: Partial<{ name: string; slug: string; description: string }>,
  ) {
    await this.access.requireRole(id, userId, ['OWNER', 'ADMIN']);
    const slug = input.slug
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      return await this.prisma.organization.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(slug !== undefined ? { slug } : {}),
          ...(input.description !== undefined
            ? { description: input.description.trim() }
            : {}),
        },
        include: {
          members: true,
          subscription: {
            select: {
              plan: true,
              status: true,
              amount: true,
              currency: true,
              areaHectares: true,
              currentPeriodEnd: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An organization with this slug already exists.');
      }
      throw error;
    }
  }

  async remove(id: string, userId: string) {
    await this.access.requireRole(id, userId, ['OWNER']);
    return this.prisma.organization.delete({
      where: { id },
      include: { members: true },
    });
  }
}
