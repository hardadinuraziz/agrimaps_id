import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PlatformRoleAssignmentService } from './platform-role-assignment.service.js';
import { PlatformRoleGuard } from './platform-role.guard.js';
import { RolesGuard } from './roles.guard.js';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret =
          process.env.JWT_SECRET ??
          (process.env.NODE_ENV === 'test'
            ? 'test-only-jwt-secret-key-thirty-two-chars'
            : undefined);
        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET must contain at least 32 characters.');
        }
        return {
          secret,
          signOptions: { expiresIn: '15m' },
        };
      },
    }),
    PrismaModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    PlatformRoleGuard,
    PlatformRoleAssignmentService,
  ],
  exports: [
    AuthService,
    JwtAuthGuard,
    RolesGuard,
    PlatformRoleGuard,
    PlatformRoleAssignmentService,
    JwtModule,
  ],
})
export class AuthModule {}
