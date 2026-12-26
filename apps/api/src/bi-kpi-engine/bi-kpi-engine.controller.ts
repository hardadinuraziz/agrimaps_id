import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { BiKpiEngineService } from './bi-kpi-engine.service.js';
import {
  CreateRefreshJobDto,
  UpdateRefreshJobDto,
  RefreshJobQueryDto,
  CreateMetricDefinitionDto,
  UpdateMetricDefinitionDto,
  MetricDefinitionQueryDto,
  ComputeKpiDto,
  AnalyticsSnapshotQueryDto,
  CreateDataQualityCheckDto,
  DataQualityCheckQueryDto,
} from './bi-kpi.dto.js';

@ApiTags('BI / KPI Engine')
@Controller('analytics/bi')
@UseGuards(JwtAuthGuard)
export class BiKpiEngineController {
  constructor(
    private readonly service: BiKpiEngineService,
    private readonly access: OrganizationAccessService,
  ) {}

  private async resolveOrgId(userId: string, headerOrgId?: string): Promise<string> {
    if (headerOrgId?.trim()) {
      return headerOrgId.trim();
    }
    const org = await this.access.getUserOrganization(userId);
    if (!org) {
      throw new BadRequestException('No organization membership found for current user.');
    }
    return org.id;
  }

  @Post('refresh-jobs')
  @ApiOperation({ summary: 'Create an analytics refresh job' })
  async createRefreshJob(
    @Body() dto: CreateRefreshJobDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.createRefreshJob(orgId, request.user.sub, dto);
  }

  @Get('refresh-jobs')
  @ApiOperation({ summary: 'List analytics refresh jobs' })
  async listRefreshJobs(
    @Query() dto: RefreshJobQueryDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.listRefreshJobs(orgId, request.user.sub, dto);
  }

  @Get('refresh-jobs/:id')
  @ApiOperation({ summary: 'Get an analytics refresh job' })
  async getRefreshJob(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.getRefreshJob(id, orgId, request.user.sub);
  }

  @Patch('refresh-jobs/:id')
  @ApiOperation({ summary: 'Update an analytics refresh job' })
  async updateRefreshJob(
    @Param('id') id: string,
    @Body() dto: UpdateRefreshJobDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.updateRefreshJob(id, orgId, request.user.sub, dto);
  }

  @Post('metrics')
  @ApiOperation({ summary: 'Create a metric definition' })
  async createMetricDefinition(
    @Body() dto: CreateMetricDefinitionDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.createMetricDefinition(orgId, request.user.sub, dto);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'List metric definitions' })
  async listMetricDefinitions(
    @Query() dto: MetricDefinitionQueryDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.listMetricDefinitions(orgId, request.user.sub, dto);
  }

  @Get('metrics/:id')
  @ApiOperation({ summary: 'Get a metric definition' })
  async getMetricDefinition(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.getMetricDefinition(id, orgId, request.user.sub);
  }

  @Patch('metrics/:id')
  @ApiOperation({ summary: 'Update a metric definition' })
  async updateMetricDefinition(
    @Param('id') id: string,
    @Body() dto: UpdateMetricDefinitionDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.updateMetricDefinition(id, orgId, request.user.sub, dto);
  }

  @Post('compute')
  @ApiOperation({ summary: 'Compute a KPI metric' })
  async computeKpi(
    @Body() dto: ComputeKpiDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.computeKpi(orgId, request.user.sub, dto);
  }

  @Get('snapshots')
  @ApiOperation({ summary: 'List analytics snapshots' })
  async listSnapshots(
    @Query() dto: AnalyticsSnapshotQueryDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.listSnapshots(orgId, request.user.sub, dto);
  }

  @Post('data-quality')
  @ApiOperation({ summary: 'Create a data quality check' })
  async createDataQualityCheck(
    @Body() dto: CreateDataQualityCheckDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.createDataQualityCheck(orgId, request.user.sub, dto);
  }

  @Get('data-quality')
  @ApiOperation({ summary: 'List data quality checks' })
  async listDataQualityChecks(
    @Query() dto: DataQualityCheckQueryDto,
    @Req() request: AuthenticatedRequest,
    @Headers('x-organization-id') headerOrgId?: string,
  ) {
    const orgId = await this.resolveOrgId(request.user.sub, headerOrgId);
    return this.service.listDataQualityChecks(orgId, request.user.sub, dto);
  }
}
