import {
  Controller,
  Get,
  Param,
  Query,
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
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('Platform Audit')
@Controller('platform/audit')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class PlatformAuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.audit.read')
  @ApiOperation({ summary: 'List platform audit log entries' })
  listAuditLog(
    @Req() request: AuthenticatedRequest,
    @Query('actorId') actorId?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('take') takeParam?: string,
  ) {
    const take = takeParam ? Number.parseInt(takeParam, 10) : 50;
    return this.prisma.administratorAuditLog.findMany({
      where: {
        ...(actorId ? { actorId } : {}),
        ...(action ? { action } : {}),
        ...(entityType ? { entityType } : {}),
      },
      orderBy: { timestamp: 'desc' },
      take,
      include: {
        actor: { select: { id: true, email: true, name: true, role: true } },
      },
    });
  }

  @Get('user/:userId')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.audit.read')
  @ApiOperation({ summary: 'List audit log entries for a user' })
  listUserAuditLog(
    @Param('userId') userId: string,
    @Query('take') takeParam?: string,
  ) {
    const take = takeParam ? Number.parseInt(takeParam, 10) : 50;
    return this.prisma.administratorAuditLog.findMany({
      where: { actorId: userId },
      orderBy: { timestamp: 'desc' },
      take,
      include: {
        actor: { select: { id: true, email: true, name: true, role: true } },
      },
    });
  }
}
