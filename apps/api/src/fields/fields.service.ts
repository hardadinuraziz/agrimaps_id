import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../prisma/prisma.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

type FieldWriteInput = {
  name: string;
  fieldCode?: string | null;
  cropType?: string | null;
  plantingDate?: string | Date | null;
  harvestDate?: string | Date | null;
  status?: string | null;
  areaHectares?: number | null;
  perimeterMeters?: number | null;
  boundaryGeoJson?: string | null;
};

@Injectable()
export class FieldsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
  ) {}

  async findByFarm(farmId: string, userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { id: farmId },
      select: { id: true, organizationId: true },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.access.requireMembership(farm.organizationId, userId);

    return this.prisma.field.findMany({
      where: { farmId },
      include: { farm: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findByUser(userId: string) {
    return this.prisma.field.findMany({
      where: { farm: { userId } },
      include: { farm: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, farmId: string, userId: string) {
    const field = await this.prisma.field.findFirst({
      where: { id, farmId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.access.requireMembership(field.farm.organizationId, userId);

    return field;
  }

  async getFieldPlotSummary(farmId: string, userId: string) {
    const fields = (await this.findByFarm(farmId, userId)) as Prisma.Field[];
    const totalArea = fields.reduce(
      (sum: number, field: Prisma.Field) => sum + Number(field.areaHectares ?? 0),
      0,
    );

    return {
      farmId,
      fieldCount: fields.length,
      totalAreaHectares: Number(totalArea.toFixed(2)),
      fields: fields.map((field: Prisma.Field) => ({
        id: field.id,
        name: field.name,
        fieldCode: field.fieldCode,
        cropType: field.cropType,
        status: field.status,
        areaHectares: Number(field.areaHectares ?? 0),
        perimeterMeters: Number(field.perimeterMeters ?? 0),
        updatedAt: field.updatedAt,
      })),
    };
  }

  async create(
    farmId: string,
    userId: string,
    data: FieldWriteInput,
  ) {
    const farm = await this.prisma.farm.findFirst({
      where: { id: farmId },
      select: { id: true, organizationId: true },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.access.requireMembership(farm.organizationId, userId);

    return this.prisma.field.create({
      data: {
        name: data.name,
        fieldCode: data.fieldCode ?? null,
        cropType: data.cropType ?? null,
        plantingDate: data.plantingDate ?? null,
        harvestDate: data.harvestDate ?? null,
        status: data.status ?? 'ACTIVE',
        areaHectares: data.areaHectares ?? null,
        perimeterMeters: data.perimeterMeters ?? null,
        boundaryGeoJson: data.boundaryGeoJson ?? null,
        farm: { connect: { id: farmId } },
      },
      include: { farm: true },
    });
  }

  async update(
    id: string,
    farmId: string,
    userId: string,
    data: Prisma.FieldUpdateInput,
  ) {
    const field = await this.prisma.field.findFirst({
      where: { id, farmId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.access.requireMembership(field.farm.organizationId, userId);

    return this.prisma.field.update({
      where: { id },
      data,
      include: { farm: true },
    });
  }

  async remove(id: string, farmId: string, userId: string) {
    const field = await this.prisma.field.findFirst({
      where: { id, farmId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.access.requireMembership(field.farm.organizationId, userId);

    return this.prisma.field.delete({
      where: { id },
      include: { farm: true },
    });
  }
}
