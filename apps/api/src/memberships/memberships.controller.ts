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
import { CreateMembershipDto, UpdateMembershipRoleDto } from './dto/membership.dto.js';
import { MembershipsService } from './memberships.service.js';

@ApiTags('Memberships')
@Controller('organizations/:organizationId/memberships')
@UseGuards(JwtAuthGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  @ApiOperation({ summary: 'List memberships for an organization' })
  list(
    @Param('organizationId') organizationId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membershipsService.listMemberships(organizationId, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Add or update a member in an organization' })
  @ApiBody({ type: CreateMembershipDto })
  create(
    @Param('organizationId') organizationId: string,
    @Body() body: CreateMembershipDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membershipsService.createMembership({
      organizationId,
      requesterId: request.user.sub,
      userId: body.userId,
      role: body.role,
    });
  }

  @Patch(':userId')
  @ApiOperation({ summary: 'Update a member role' })
  @ApiParam({ name: 'organizationId', type: String })
  @ApiParam({ name: 'userId', type: String })
  updateRole(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Body() body: UpdateMembershipRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membershipsService.updateRole(
      organizationId,
      request.user.sub,
      userId,
      body.role,
    );
  }

  @Delete(':userId')
  @ApiOperation({ summary: 'Remove a member from an organization' })
  remove(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membershipsService.removeMembership(
      organizationId,
      request.user.sub,
      userId,
    );
  }
}
