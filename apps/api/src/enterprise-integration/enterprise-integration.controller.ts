import {
  Body,
  Controller,
  Delete,
  Get,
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
import { EnterpriseIntegrationService } from './enterprise-integration.service.js';
import {
  CreateIntegrationDto,
  UpdateIntegrationDto,
  IntegrationQueryDto,
} from './enterprise-integration.dto.js';

@ApiTags('Enterprise Integration')
@Controller('analytics/enterprise/integration')
@UseGuards(JwtAuthGuard)
export class EnterpriseIntegrationController {
  constructor(private readonly service: EnterpriseIntegrationService) {}

  @Post()
  @ApiOperation({ summary: 'Create or list enterprise integrations' })
  async createOrListIntegrations(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    // If body has pagination params or is empty, treat as list request
    if (
      body.take !== undefined ||
      body.skip !== undefined ||
      Object.keys(body).length === 0
    ) {
      return this.service.listIntegrations(
        request.user.sub,
        request.user.sub,
        body as IntegrationQueryDto,
      );
    }
    // Otherwise treat as create request
    return this.service.createIntegration(
      request.user.sub,
      request.user.sub,
      body as CreateIntegrationDto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List enterprise integrations' })
  listIntegrations(
    @Query() dto: IntegrationQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listIntegrations(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an enterprise integration' })
  getIntegration(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getIntegration(
      id,
      request.user.sub,
      request.user.sub,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an enterprise integration' })
  updateIntegration(
    @Param('id') id: string,
    @Body() dto: UpdateIntegrationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateIntegration(
      id,
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an enterprise integration' })
  deleteIntegration(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.deleteIntegration(
      id,
      request.user.sub,
      request.user.sub,
    );
  }

  @Post(':id/sync')
  @ApiOperation({ summary: 'Sync an enterprise integration' })
  syncIntegration(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.syncIntegration(
      id,
      request.user.sub,
      request.user.sub,
    );
  }
}
