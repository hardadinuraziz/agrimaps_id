import {
  Controller,
  Get,
  Param,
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
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('Platform Security')
@Controller('platform/security')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class PlatformSecurityController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('super-admin-count')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.admins.read')
  @ApiOperation({ summary: 'Count Platform Super Administrators' })
  async getSuperAdminCount() {
    const count = await this.prisma.user.count({
      where: { role: 'PLATFORM_SUPER_ADMIN' },
    });
    return { count };
  }

  @Get('active-sessions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.security.read')
  @ApiOperation({ summary: 'Count active sessions across all users' })
  async getActiveSessions() {
    const count = await this.prisma.administratorSession.count({
      where: { revokedAt: null },
    });
    return { count };
  }

  @Get('mfa-status')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.security.read')
  @ApiOperation({ summary: 'Get MFA enablement statistics' })
  async getMfaStatus() {
    const enabled = await this.prisma.administratorMfa.count({
      where: { isEnabled: true },
    });
    const total = await this.prisma.administratorMfa.count();
    return { enabled, total };
  }
}
