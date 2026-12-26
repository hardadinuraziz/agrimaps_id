import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { OrganizationsService } from './organizations.service.js';

@ApiTags('Organizations')
@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Get()
  @ApiOperation({ summary: 'List organizations the authenticated user belongs to' })
  findAll(@Req() request: AuthenticatedRequest) {
    return this.organizationsService.findAll(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an organization the authenticated user belongs to' })
  @ApiParam({ name: 'id', type: String })
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.organizationsService.findOne(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create an organization' })
  @ApiBody({ type: CreateOrganizationDto })
  create(
    @Body() dto: CreateOrganizationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.organizationsService.create({
      name: dto.name,
      slug: dto.slug,
      description: dto.description,
      ownerId: request.user.sub,
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update organization metadata' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateOrganizationDto })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateOrganizationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.organizationsService.update(id, request.user.sub, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an organization' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.organizationsService.remove(id, request.user.sub);
  }
}
