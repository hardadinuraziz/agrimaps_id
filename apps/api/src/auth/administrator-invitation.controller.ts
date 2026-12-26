import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Delete,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PlatformPermissionGuard } from '../auth/platform-permission.guard.js';
import {
  PlatformRoles,
  PlatformRole,
} from '../auth/platform-role.decorator.js';
import { RequirePermissions } from '../auth/permission.decorator.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { AdministratorInvitationService } from './administrator-invitation.service.js';

@ApiTags('Platform Invitations')
@Controller('platform/invitations')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class AdministratorInvitationController {
  constructor(private readonly invitations: AdministratorInvitationService) {}

  @Post()
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.admins.create')
  @ApiOperation({ summary: 'Create an administrator invitation' })
  createInvitation(
    @Body() body: { email: string; role: string; organizationId?: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.invitations.createInvitation({
      ...body,
      invitedBy: request.user.sub,
    });
  }

  @Get()
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.admins.read')
  @ApiOperation({ summary: 'List administrator invitations' })
  listInvitations(@Req() request: AuthenticatedRequest) {
    return this.invitations.listInvitations(request.user.sub);
  }

  @Post('accept')
  @ApiOperation({ summary: 'Accept an administrator invitation' })
  acceptInvitation(
    @Body() body: { token: string; password: string; name: string },
  ) {
    return this.invitations.acceptInvitation(body.token, {
      password: body.password,
      name: body.name,
    });
  }

  @Delete('revoke/:token')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.admins.create')
  @ApiOperation({ summary: 'Revoke an administrator invitation' })
  revokeInvitation(
    @Param('token') token: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.invitations.revokeInvitation(token, request.user.sub);
  }
}
