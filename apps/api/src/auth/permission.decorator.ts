import { SetMetadata } from '@nestjs/common';
import type { PlatformRole } from './platform-role.decorator.js';

export const PERMISSIONS_KEY = 'permissions';

export type Permission = string;

export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireAnyPermission = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, { mode: 'any', permissions });

export const RequireAllPermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, { mode: 'all', permissions });

export type { PlatformRole };
