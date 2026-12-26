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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PlatformPermissionGuard } from '../auth/platform-permission.guard.js';
import {
  PlatformRoles,
  PlatformRole,
} from '../auth/platform-role.decorator.js';
import { RequirePermissions } from '../auth/permission.decorator.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { PermissionService } from '../auth/permission.service.js';
import { PlatformAuthorizationService } from '../auth/platform-authorization.service.js';

@ApiTags('Platform Authorization')
@Controller('platform/authorization')
@UseGuards(JwtAuthGuard, PlatformPermissionGuard)
export class PlatformAuthorizationController {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly platformAuth: PlatformAuthorizationService,
  ) {}

  @Get('permissions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.roles.read')
  @ApiOperation({ summary: 'List all permissions' })
  listPermissions() {
    return this.permissionService.listPermissions();
  }

  @Post('permissions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.roles.assign')
  @ApiOperation({ summary: 'Create a new permission' })
  createPermission(@Body() body: {
    key: string;
    name: string;
    description?: string;
    category: string;
  }) {
    return this.permissionService.createPermission(body);
  }

  @Get('roles/:role/permissions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN, PlatformRole.ADMIN)
  @RequirePermissions('platform.roles.read')
  @ApiOperation({ summary: 'List permissions for a role' })
  listRolePermissions(@Param('role') role: PlatformRole) {
    return this.permissionService.listRolePermissions(role);
  }

  @Post('roles/:role/permissions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.roles.assign')
  @ApiOperation({ summary: 'Assign a permission to a role' })
  assignPermissionToRole(
    @Param('role') role: PlatformRole,
    @Body() body: { permissionKey: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.permissionService.assignPermissionToRole(
      role,
      body.permissionKey,
      request.user.sub,
    );
  }

  @Delete('roles/:role/permissions/:permissionKey')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.roles.assign')
  @ApiOperation({ summary: 'Revoke a permission from a role' })
  revokePermissionFromRole(
    @Param('role') role: PlatformRole,
    @Param('permissionKey') permissionKey: string,
  ) {
    return this.permissionService.revokePermissionFromRole(
      role,
      permissionKey,
    );
  }

  @Get('my-permissions')
  @ApiOperation({ summary: 'Get current user permissions' })
  getMyPermissions(@Req() request: AuthenticatedRequest) {
    return this.platformAuth.getUserPermissions(request.user.sub);
  }

  @Get('seed-permissions')
  @PlatformRoles(PlatformRole.PLATFORM_SUPER_ADMIN)
  @RequirePermissions('platform.roles.assign')
  @ApiOperation({ summary: 'Seed default permissions' })
  seedPermissions() {
    return this.permissionService.seedDefaultPermissions();
  }
}
