import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { CustomerAuditService } from '../../audit/customer-audit.service.js';

@Injectable()
export class OrganizationProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async getOrCreate(organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    let profile = await this.prisma.organizationProfile.findUnique({
      where: { organizationId },
    });
    if (!profile) {
      profile = await this.prisma.organizationProfile.create({
        data: { organizationId },
      });
    }
    return profile;
  }

  async update(
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.organizationProfile.findUnique({
      where: { organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Organization profile not found.');
    }
    const record = await this.prisma.organizationProfile.update({
      where: { organizationId },
      data: { ...input, updatedBy },
    });
    await this.audit.logOrganizationProfile(
      updatedBy,
      organizationId,
      'ORGANIZATION_PROFILE_UPDATED',
      {
        businessType: existing.businessType,
        taxId: existing.taxId,
        phone: existing.phone,
        address: existing.address,
        city: existing.city,
        country: existing.country,
      },
      {
        businessType: input.businessType,
        taxId: input.taxId,
        phone: input.phone,
        address: input.address,
        city: input.city,
        country: input.country,
      },
    );
    return record;
  }

  async remove(organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.organizationProfile.findUnique({
      where: { organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Organization profile not found.');
    }
    await this.audit.logOrganizationProfile(
      userId,
      organizationId,
      'ORGANIZATION_PROFILE_DELETED',
      {
        businessType: existing.businessType,
        taxId: existing.taxId,
        status: existing.status,
      },
      undefined,
    );
    return this.prisma.organizationProfile.delete({ where: { organizationId } });
  }
}
