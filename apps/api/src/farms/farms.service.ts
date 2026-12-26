import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../prisma/prisma.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

@Injectable()
export class FarmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
  ) {}

  async findAll(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      select: { organizationId: true },
    });
    const organizationIds = memberships.map(
      (m: { organizationId: string }) => m.organizationId,
    );

    if (organizationIds.length === 0) {
      return [];
    }

    return this.prisma.farm.findMany({
      where: { organizationId: { in: organizationIds } },
      include: { user: true, fields: true, organization: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { id },
      include: { user: true, fields: true, organization: true },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.access.requireMembership(farm.organizationId, userId);

    return farm;
  }

  async getPortfolioSummary(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      select: { organizationId: true },
    });
    const organizationIds = memberships.map(
      (m: { organizationId: string }) => m.organizationId,
    );

    if (organizationIds.length === 0) {
      return {
        userId,
        farmCount: 0,
        fieldCount: 0,
        totalAreaHectares: 0,
        farms: [],
      };
    }

    const farms = (await this.prisma.farm.findMany({
      where: { organizationId: { in: organizationIds } },
      include: { fields: true },
      orderBy: { createdAt: 'desc' },
    })) as Array<Prisma.Farm & { fields?: Prisma.Field[] }>;

    const totalArea = farms.reduce(
      (sum: number, farm: Prisma.Farm & { fields?: Prisma.Field[] }) =>
        sum + Number(farm.areaHectares ?? 0),
      0,
    );

    return {
      userId,
      farmCount: farms.length,
      fieldCount: farms.reduce(
        (sum: number, farm: Prisma.Farm & { fields?: Prisma.Field[] }) =>
          sum + (farm.fields?.length ?? 0),
        0,
      ),
      totalAreaHectares: Number(totalArea.toFixed(2)),
      farms: farms.map((farm: Prisma.Farm & { fields?: Prisma.Field[] }) => ({
        id: farm.id,
        name: farm.name,
        description: farm.description,
        address: farm.address,
        location: farm.location,
        status: farm.status,
        fieldCount: farm.fields?.length ?? 0,
        areaHectares: Number(farm.areaHectares ?? 0),
        updatedAt: farm.updatedAt,
      })),
    };
  }

  async create(
    data: Prisma.FarmCreateInput,
    userId: string,
  ) {
    await this.access.requireMembership(data.organizationId, userId);

    return this.prisma.farm.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        address: data.address ?? null,
        location: data.location ?? null,
        areaHectares: data.areaHectares ?? null,
        status: data.status ?? 'ACTIVE',
        organizationId: data.organizationId,
        user: { connect: { id: userId } },
      },
      include: { user: true, fields: true, organization: true },
    });
  }

  async update(
    id: string,
    data: Prisma.FarmUpdateInput,
    userId: string,
  ) {
    const farm = await this.prisma.farm.findFirst({
      where: { id },
      select: { id: true, organizationId: true },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.access.requireMembership(farm.organizationId, userId);

    const updateData: Prisma.FarmUpdateInput = { ...data };
    delete (updateData as { organizationId?: string }).organizationId;

    return this.prisma.farm.update({
      where: { id },
      data: updateData,
      include: { user: true, fields: true, organization: true },
    });
  }

  async remove(id: string, userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { id },
      select: { id: true, organizationId: true },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.access.requireMembership(farm.organizationId, userId);

    return this.prisma.farm.delete({
      where: { id },
      include: { user: true, fields: true, organization: true },
    });
  }
}
