import type { Request } from 'express';
import type { UserRole } from '../prisma/prisma.types.js';

export type AuthTokenPayload = {
  sub: string;
  email: string;
  role: UserRole;
};

export type AuthenticatedRequest = Request & {
  user: AuthTokenPayload;
};
