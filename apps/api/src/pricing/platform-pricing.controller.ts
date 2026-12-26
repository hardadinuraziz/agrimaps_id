import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PlatformRoleGuard } from '../auth/platform-role.guard.js';
import { PlatformPermissionGuard } from '../auth/platform-permission.guard.js';
import {
  PlatformRoles,
  PlatformRole,
} from '../auth/platform-role.decorator.js';
import { RequirePermissions } from '../auth/permission.decorator.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { PricingService, PriceInput } from './pricing.service.js';
import { PersistentPriceApprovalService } from './price-approval-persistence.service.js';
import { PriceAuditLogPersistenceService } from './price-audit-log-persistence.service.js';
import type { PriceApprovalStatus } from './price-approval-persistence.service.js';

type PriceApprovalState = {
  planPriceId: string;
  status: PriceApprovalStatus;
  requestedBy: string | null;
  approvedBy: string | null;
  requestedAt: Date | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  effectiveDate: Date | null;
  scheduledPublishAt: Date | null;
  publishedAt: Date | null;
  version: number;
};

interface CreateDraftPriceInput extends PriceInput {
  createdBy?: string;
  updatedBy?: string;
  scheduledPublishAt?: string;
}

@ApiTags('Platform Pricing')
@Controller('admin/platform/pricing')
@UseGuards(JwtAuthGuard, PlatformRoleGuard, PlatformPermissionGuard)
export class PlatformPricingController {
  constructor(
    private readonly pricing: PricingService,
    private readonly approval: PersistentPriceApprovalService,
    private readonly auditLog: PriceAuditLogPersistenceService,
  ) {}

  @Post('prices')
  @PlatformRoles(PlatformRole.BILLING_ADMIN, PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.create')
  @ApiOperation({ summary: 'Create a draft price (versioned)' })
  createDraftPrice(
    @Body() body: CreateDraftPriceInput,
    @Req() request: AuthenticatedRequest,
  ) {
    const actorId = request.user.sub;
    return this.pricing
      .createPrice({
        ...body,
        status: body.status ?? 'DRAFT',
        createdBy: actorId,
        updatedBy: actorId,
      })
      .then((created) => {
        this.pricing.registerDraft(
          created.id,
          actorId,
          created.version,
          created.effectiveDate ?? null,
          body.scheduledPublishAt ? new Date(body.scheduledPublishAt) : null,
        );
        return created;
      });
  }

  @Post('prices/:id/submit')
  @PlatformRoles(PlatformRole.BILLING_ADMIN, PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.submit')
  @ApiOperation({ summary: 'Submit a draft price for approval (DRAFT → PENDING_APPROVAL)' })
  submitForApproval(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.approval.submitForApproval(id, request.user.sub);
  }

  @Post('prices/:id/approve')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.approve')
  @ApiOperation({ summary: 'Approve a pending price (PENDING_APPROVAL → APPROVED). Creator cannot approve own price.' })
  approvePrice(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.approval.approve(id, request.user.sub);
  }

  @Post('prices/:id/reject')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.approve')
  @ApiOperation({ summary: 'Reject a pending price (PENDING_APPROVAL → DRAFT)' })
  rejectPrice(
    @Param('id') id: string,
    @Body() body: { rejectionReason: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.approval.reject(id, request.user.sub, body.rejectionReason);
  }

  @Post('prices/:id/publish')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.publish')
  @ApiOperation({ summary: 'Publish an approved price (APPROVED → PUBLISHED). Published prices are immutable.' })
  publishPrice(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.pricing.publishPrice(id, request.user.sub);
  }

  @Post('prices/:id/archive')
  @PlatformRoles(PlatformRole.BILLING_ADMIN, PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.archive')
  @ApiOperation({ summary: 'Archive a price (→ ARCHIVED)' })
  archivePrice(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.pricing.archivePrice(id, request.user.sub);
  }

  @Get('prices/:id/approval-state')
  @PlatformRoles(
    PlatformRole.BILLING_ADMIN,
    PlatformRole.PLATFORM_SUPER_ADMIN,
  )
  @RequirePermissions('pricing.plans.read')
  @ApiOperation({ summary: 'Get the approval state of a price' })
  getApprovalState(@Param('id') id: string) {
    return this.approval.getApprovalState(id);
  }

  @Get('pending-approvals')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('pricing.prices.read')
  @ApiOperation({ summary: 'List all prices pending approval' })
  listPendingApprovals() {
    return this.approval.listPendingApprovals();
  }

  @Get('audit-log')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.audit.read')
  @ApiOperation({ summary: 'List all pricing audit log entries' })
  listAuditLog(@Query('limit') limitParam?: string) {
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 50;
    return this.auditLog.listAll().then((logs) => logs.slice(0, limit));
  }
}
