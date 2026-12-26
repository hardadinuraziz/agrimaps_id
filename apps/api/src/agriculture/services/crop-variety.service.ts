import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateCropCategoryDto {
  name: string;
  description?: string;
  organizationId: string;
}

export interface UpdateCropCategoryDto {
  name?: string;
  description?: string;
}

export interface CreateCropVarietyDto {
  name: string;
  categoryId: string;
  scientificName?: string;
  family?: string;
  season?: string;
  maturityDays?: number;
  optimalPhMin?: number;
  optimalPhMax?: number;
  waterRequirementMm?: number;
  description?: string;
  status?: string;
}

export interface UpdateCropVarietyDto {
  name?: string;
  categoryId?: string;
  scientificName?: string;
  family?: string;
  season?: string;
  maturityDays?: number;
  optimalPhMin?: number;
  optimalPhMax?: number;
  waterRequirementMm?: number;
  description?: string;
  status?: string;
}

@Injectable()
export class CropVarietyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createCropCategory(
    dto: CreateCropCategoryDto,
    userId: string,
  ) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    const existing = await this.prisma.cropCategory.findFirst({
      where: {
        organizationId: dto.organizationId,
        name: dto.name,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Crop category '${dto.name}' already exists in this organization.`,
      );
    }

    return this.prisma.cropCategory.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        organizationId: dto.organizationId,
      },
    });
  }

  async listCropCategories(
    organizationId: string,
    userId: string,
  ) {
    await this.organizationAccess.requireMembership(
      organizationId,
      userId,
    );

    return this.prisma.cropCategory.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' },
      include: {
        cropVarieties: {
          where: { status: 'ACTIVE' },
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  async updateCropCategory(
    categoryId: string,
    dto: UpdateCropCategoryDto,
    userId: string,
  ) {
    const category = await this.prisma.cropCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Crop category not found.');
    }

    await this.organizationAccess.requireMembership(
      category.organizationId,
      userId,
    );

    return this.prisma.cropCategory.update({
      where: { id: categoryId },
      data: {
        name: dto.name,
        description: dto.description ?? null,
      },
    });
  }

  async deleteCropCategory(
    categoryId: string,
    userId: string,
  ) {
    const category = await this.prisma.cropCategory.findUnique({
      where: { id: categoryId },
      include: { cropVarieties: true },
    });

    if (!category) {
      throw new NotFoundException('Crop category not found.');
    }

    await this.organizationAccess.requireMembership(
      category.organizationId,
      userId,
    );

    if (category.cropVarieties.length > 0) {
      throw new BadRequestException(
        'Cannot delete category with associated crop varieties.',
      );
    }

    return this.prisma.cropCategory.delete({
      where: { id: categoryId },
    });
  }

  async createCropVariety(
    dto: CreateCropVarietyDto,
    userId: string,
  ) {
    const category = await this.prisma.cropCategory.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Crop category not found.');
    }

    await this.organizationAccess.requireMembership(
      category.organizationId,
      userId,
    );

    const existing = await this.prisma.cropVariety.findFirst({
      where: {
        categoryId: dto.categoryId,
        name: dto.name,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Crop variety '${dto.name}' already exists in this category.`,
      );
    }

    return this.prisma.cropVariety.create({
      data: {
        name: dto.name,
        categoryId: dto.categoryId,
        scientificName: dto.scientificName ?? null,
        family: dto.family ?? null,
        season: dto.season ?? null,
        maturityDays: dto.maturityDays ?? null,
        optimalPhMin: dto.optimalPhMin ?? null,
        optimalPhMax: dto.optimalPhMax ?? null,
        waterRequirementMm: dto.waterRequirementMm ?? null,
        description: dto.description ?? null,
        status: dto.status ?? 'ACTIVE',
      },
    });
  }

  async listCropVarieties(
    organizationId: string,
    userId: string,
    categoryId?: string,
  ) {
    await this.organizationAccess.requireMembership(
      organizationId,
      userId,
    );

    return this.prisma.cropVariety.findMany({
      where: {
        category: {
          organizationId,
        },
        ...(categoryId ? { categoryId } : {}),
      },
      orderBy: { name: 'asc' },
      include: {
        category: true,
      },
    });
  }

  async updateCropVariety(
    varietyId: string,
    dto: UpdateCropVarietyDto,
    userId: string,
  ) {
    const variety = await this.prisma.cropVariety.findUnique({
      where: { id: varietyId },
      include: { category: true },
    });

    if (!variety) {
      throw new NotFoundException('Crop variety not found.');
    }

    if (dto.categoryId && dto.categoryId !== variety.categoryId) {
      const category = await this.prisma.cropCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException('Target crop category not found.');
      }
      await this.organizationAccess.requireMembership(
        category.organizationId,
        userId,
      );
    } else {
      await this.organizationAccess.requireMembership(
        variety.category.organizationId,
        userId,
      );
    }

    return this.prisma.cropVariety.update({
      where: { id: varietyId },
      data: {
        name: dto.name,
        categoryId: dto.categoryId,
        scientificName: dto.scientificName,
        family: dto.family,
        season: dto.season,
        maturityDays: dto.maturityDays,
        optimalPhMin: dto.optimalPhMin,
        optimalPhMax: dto.optimalPhMax,
        waterRequirementMm: dto.waterRequirementMm,
        description: dto.description,
        status: dto.status,
      },
    });
  }

  async deleteCropVariety(varietyId: string, userId: string) {
    const variety = await this.prisma.cropVariety.findUnique({
      where: { id: varietyId },
      include: { category: true },
    });

    if (!variety) {
      throw new NotFoundException('Crop variety not found.');
    }

    await this.organizationAccess.requireMembership(
      variety.category.organizationId,
      userId,
    );

    const cycles = await this.prisma.cropCycle.count({
      where: { cropVarietyId: varietyId },
    });

    if (cycles > 0) {
      throw new BadRequestException(
        'Cannot delete crop variety with associated crop cycles.',
      );
    }

    return this.prisma.cropVariety.delete({
      where: { id: varietyId },
    });
  }
}
