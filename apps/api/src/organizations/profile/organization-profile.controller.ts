import {
  Controller,
  Get,
  Patch,
  Delete,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { OrganizationProfileService } from './organization-profile.service.js';
import { UpdateOrganizationProfileDto } from './organization-profile.dto.js';

@ApiTags('Organization Profile')
@Controller('organizations/profile')
@UseGuards(JwtAuthGuard)
export class OrganizationProfileController {
  constructor(private readonly service: OrganizationProfileService) {}

  @Get()
  @ApiOperation({ summary: 'Get organization profile' })
  get(@Req() request: AuthenticatedRequest) {
    return this.service.getOrCreate(request.user.sub, request.user.sub);
  }

  @Patch()
  @ApiOperation({ summary: 'Update organization profile' })
  update(
    @Body() dto: UpdateOrganizationProfileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(request.user.sub, dto, request.user.sub);
  }

  @Delete()
  @ApiOperation({ summary: 'Delete organization profile' })
  remove(@Req() request: AuthenticatedRequest) {
    return this.service.remove(request.user.sub, request.user.sub);
  }
}
