import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './auth.module.js';

// Services
import { PermissionService } from './permission.service.js';
import { PlatformAuthorizationService } from './platform-authorization.service.js';
import { AdministratorBootstrapService } from './administrator-bootstrap.service.js';
import { AdministratorInvitationService } from './administrator-invitation.service.js';
import { AdministratorSessionService } from './administrator-session.service.js';
import { AdministratorMfaService } from './administrator-mfa.service.js';

// Controllers
import { AdministratorBootstrapController } from './administrator-bootstrap.controller.js';
import { AdministratorInvitationController } from './administrator-invitation.controller.js';
import { AdministratorSessionController } from './administrator-session.controller.js';
import { AdministratorMfaController } from './administrator-mfa.controller.js';
import { PlatformAuthorizationController } from './platform-authorization.controller.js';
import { PlatformAuditController } from './platform-audit.controller.js';
import { PlatformSecurityController } from './platform-security.controller.js';

// Guards
import { PermissionsGuard } from './permissions.guard.js';
import { PlatformPermissionGuard } from './platform-permission.guard.js';

@Module({
  imports: [PrismaModule, AuthModule, JwtModule],
  controllers: [
    AdministratorBootstrapController,
    AdministratorInvitationController,
    AdministratorSessionController,
    AdministratorMfaController,
    PlatformAuthorizationController,
    PlatformAuditController,
    PlatformSecurityController,
  ],
  providers: [
    PermissionService,
    PlatformAuthorizationService,
    AdministratorBootstrapService,
    AdministratorInvitationService,
    AdministratorSessionService,
    AdministratorMfaService,
    PermissionsGuard,
    PlatformPermissionGuard,
  ],
  exports: [
    PermissionService,
    PlatformAuthorizationService,
    AdministratorBootstrapService,
    AdministratorInvitationService,
    AdministratorSessionService,
    AdministratorMfaService,
    PermissionsGuard,
    PlatformPermissionGuard,
  ],
})
export class PlatformAuthorizationModule {}
