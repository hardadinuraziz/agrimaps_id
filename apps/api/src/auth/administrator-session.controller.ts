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
import { AdministratorSessionService } from './administrator-session.service.js';

@ApiTags('Platform Sessions')
@Controller('platform/sessions')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class AdministratorSessionController {
  constructor(private readonly sessions: AdministratorSessionService) {}

  @Get('me')
  @ApiOperation({ summary: 'List current user sessions' })
  listMySessions(@Req() request: AuthenticatedRequest) {
    return this.sessions.listSessions(request.user.sub, request.user.sub);
  }

  @Get(':userId')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.security.read')
  @ApiOperation({ summary: 'List sessions for a user' })
  listUserSessions(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sessions.listSessions(userId, request.user.sub);
  }

  @Delete(':sessionId/revoke')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.security.manage')
  @ApiOperation({ summary: 'Revoke a session' })
  revokeSession(
    @Param('sessionId') sessionId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sessions.revokeSession(sessionId, request.user.sub);
  }

  @Delete(':userId/revoke-all')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.security.manage')
  @ApiOperation({ summary: 'Revoke all sessions for a user' })
  revokeAllSessions(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sessions.revokeAllSessions(userId, request.user.sub);
  }

  @Get(':userId/history')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.security.read')
  @ApiOperation({ summary: 'Get login history for a user' })
  getLoginHistory(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.sessions.getLoginHistory(userId, request.user.sub);
  }
}
