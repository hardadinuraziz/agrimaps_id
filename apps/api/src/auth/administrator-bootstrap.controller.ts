import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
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
import { AdministratorBootstrapService } from './administrator-bootstrap.service.js';

@ApiTags('Platform Admin')
@Controller('platform/admin')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class AdministratorBootstrapController {
  constructor(private readonly bootstrapService: AdministratorBootstrapService) {}

  @Post('bootstrap')
  @ApiOperation({ summary: 'Bootstrap the first Platform Super Administrator' })
  async bootstrap(@Body() body: {
    email: string;
    password: string;
    name?: string;
  }) {
    return this.bootstrapService.bootstrapSuperAdmin(body);
  }

  @Get('is-bootstrapped')
  @ApiOperation({ summary: 'Check if platform is bootstrapped' })
  async isBootstrapped() {
    return { bootstrapped: await this.bootstrapService.isBootstrapped() };
  }

  @Patch('administrators/:id/suspend')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.admins.suspend')
  @ApiOperation({ summary: 'Suspend or reactivate an administrator' })
  async suspendAdministrator(
    @Param('id') id: string,
    @Body() body: { suspend: boolean },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bootstrapService.suspendAdministrator(
      request.user.sub,
      id,
      body.suspend,
    );
  }

  @Patch('administrators/:id/role')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.admins.update')
  @ApiOperation({ summary: 'Change an administrator role' })
  async changeAdministratorRole(
    @Param('id') id: string,
    @Body() body: { role: PlatformRole },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bootstrapService.changeAdministratorRole(
      request.user.sub,
      id,
      body.role,
    );
  }
}
