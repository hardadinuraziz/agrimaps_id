import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateListingDto {
  organizationId: string;
  sellerId: string;
  title: string;
  description?: string;
  category: string;
  quantity?: number;
  unit?: string;
  price: number;
  currency?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  status?: string;
  images?: any;
  metadata?: any;
}

export interface UpdateListingDto {
  title?: string;
  description?: string;
  category?: string;
  quantity?: number;
  unit?: string;
  price?: number;
  currency?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  status?: string;
  images?: any;
  metadata?: any;
}

export interface ListingFilters {
  organizationId?: string;
  category?: string;
  status?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

const VALID_CATEGORIES = [
  'SEED',
  'FERTILIZER',
  'PESTICIDE',
  'EQUIPMENT',
  'PRODUCE',
  'SERVICE',
  'LAND_LEASE',
];

const VALID_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'SOLD', 'ARCHIVED'];

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateListingDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    if (!VALID_CATEGORIES.includes(dto.category)) {
      throw new BadRequestException(
        `Invalid category. Valid categories: ${VALID_CATEGORIES.join(', ')}`,
      );
    }

    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status. Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    return this.prisma.marketplaceListing.create({
      data: {
        organizationId: dto.organizationId,
        sellerId: dto.sellerId,
        title: dto.title,
        description: dto.description ?? null,
        category: dto.category,
        quantity: dto.quantity ?? null,
        unit: dto.unit ?? null,
        price: dto.price,
        currency: dto.currency ?? 'IDR',
        location: dto.location ?? null,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        status: dto.status ?? 'DRAFT',
        images: dto.images ?? [],
        metadata: dto.metadata ?? {},
      },
    });
  }

  async list(filters: ListingFilters) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (filters.organizationId) where.organizationId = filters.organizationId;
    if (filters.category) where.category = filters.category;
    if (filters.status) where.status = filters.status;

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.price = {};
      if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
      if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
    }

    const [listings, total] = await this.prisma.$transaction(async (tx) => {
      const [listings, total] = await Promise.all([
        tx.marketplaceListing.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        tx.marketplaceListing.count({ where }),
      ]);
      return [listings, total];
    });

    return {
      listings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(listingId: string) {
    const listing = await this.prisma.marketplaceListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found.');
    }

    return listing;
  }

  async update(listingId: string, dto: UpdateListingDto, userId: string) {
    const listing = await this.getOne(listingId);

    await this.organizationAccess.requireMembership(
      listing.organizationId,
      userId,
    );

    if (dto.category && !VALID_CATEGORIES.includes(dto.category)) {
      throw new BadRequestException(
        `Invalid category. Valid categories: ${VALID_CATEGORIES.join(', ')}`,
      );
    }

    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status. Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    return this.prisma.marketplaceListing.update({
      where: { id: listingId },
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        quantity: dto.quantity,
        unit: dto.unit,
        price: dto.price,
        currency: dto.currency,
        location: dto.location,
        latitude: dto.latitude,
        longitude: dto.longitude,
        status: dto.status,
        images: dto.images,
        metadata: dto.metadata,
      },
    });
  }

  async delete(listingId: string, userId: string) {
    const listing = await this.getOne(listingId);

    await this.organizationAccess.requireMembership(
      listing.organizationId,
      userId,
    );

    return this.prisma.marketplaceListing.delete({
      where: { id: listingId },
    });
  }

  async getStats(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const [total, byStatus, byCategory] = await this.prisma.$transaction(
      async (tx) => {
        const [total, byStatus, byCategory] = await Promise.all([
          tx.marketplaceListing.count({ where: { organizationId } }),
          tx.marketplaceListing.groupBy({
            by: ['status'],
            where: { organizationId },
            _count: { id: true },
          }),
          tx.marketplaceListing.groupBy({
            by: ['category'],
            where: { organizationId },
            _count: { id: true },
          }),
        ]);
        return [total, byStatus, byCategory];
      },
    );

    return {
      total,
      byStatus: byStatus.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.status] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
      byCategory: byCategory.reduce(
        (acc: Record<string, number>, b: any) => {
          acc[b.category] = b._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
    };
  }
}