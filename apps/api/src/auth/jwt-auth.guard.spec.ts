import { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from './auth-request.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

describe('JwtAuthGuard', () => {
  const jwtService = new JwtService({ secret: 'test-secret' });
  let guard: JwtAuthGuard;
  let request: Partial<AuthenticatedRequest>;

  function context(): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;
  }

  beforeEach(() => {
    guard = new JwtAuthGuard(jwtService);
    request = { headers: {} } as AuthenticatedRequest;
  });

  it('rejects requests without a bearer token', async () => {
    await expect(guard.canActivate(context())).rejects.toThrow(
      'bearer access token is required',
    );
  });

  it('validates token claims and attaches the authenticated principal', async () => {
    const token = await jwtService.signAsync({
      sub: 'user_1',
      email: 'farmer@example.com',
      role: 'FARMER',
    });
    request.headers = { authorization: `Bearer ${token}` } as never;

    await expect(guard.canActivate(context())).resolves.toBe(true);
    expect(request.user).toMatchObject({
      sub: 'user_1',
      email: 'farmer@example.com',
      role: 'FARMER',
    });
  });

  it('rejects expired or malformed tokens', async () => {
    request.headers = { authorization: 'Bearer invalid' } as never;
    await expect(guard.canActivate(context())).rejects.toThrow('invalid or expired');
  });
});

describe('RolesGuard', () => {
  it('denies access when the authenticated role is not permitted', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { sub: 'user_1', email: 'user@example.com', role: 'FARMER' },
        }),
      }),
    } as unknown as ExecutionContext;

    expect(() => guard.canActivate(context)).toThrow('do not have permission');
  });
});
