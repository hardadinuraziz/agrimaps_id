import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PlatformPermissionGuard } from '../auth/platform-permission.guard.js';
import { RequirePermissions } from '../auth/permission.decorator.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { AdministratorMfaService } from './administrator-mfa.service.js';

@ApiTags('Platform MFA')
@Controller('platform/mfa')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class AdministratorMfaController {
  constructor(private readonly mfa: AdministratorMfaService) {}

  @Post('setup')
  @ApiOperation({ summary: 'Set up MFA for current user' })
  setupMfa(@Req() request: AuthenticatedRequest) {
    return this.mfa.setupMfa(request.user.sub);
  }

  @Post('enable')
  @ApiOperation({ summary: 'Enable MFA with verification token' })
  enableMfa(
    @Body() body: { token: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mfa.enableMfa(request.user.sub, body.token);
  }

  @Post('disable')
  @ApiOperation({ summary: 'Disable MFA for current user' })
  disableMfa(@Req() request: AuthenticatedRequest) {
    return this.mfa.disableMfa(request.user.sub, request.user.sub);
  }

  @Post('verify')
  @ApiOperation({ summary: 'Verify MFA token' })
  verifyMfa(
    @Body() body: { token: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mfa.verifyMfa(request.user.sub, body.token);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get MFA status for current user' })
  getMfaStatus(@Req() request: AuthenticatedRequest) {
    return this.mfa.getMfaStatus(request.user.sub);
  }
}
