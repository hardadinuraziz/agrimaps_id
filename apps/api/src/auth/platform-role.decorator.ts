import { SetMetadata } from '@nestjs/common';

export const PLATFORM_ROLES_KEY = 'platformRoles';

export const PlatformRole = {
  PLATFORM_SUPER_ADMIN: 'PLATFORM_SUPER_ADMIN',
  ADMIN: 'ADMIN',
  BILLING_ADMIN: 'BILLING_ADMIN',
  ANALYST: 'ANALYST',
} as const;

export type PlatformRole = (typeof PlatformRole)[keyof typeof PlatformRole];

export const PlatformRoles = (...roles: PlatformRole[]) =>
  SetMetadata(PLATFORM_ROLES_KEY, roles);
