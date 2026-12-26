import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let jwtService: JwtService;

  beforeEach(() => {
    jwtService = new JwtService({ secret: 'test-secret' });
    prisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    service = new AuthService(jwtService, prisma as never);
  });

  it('registers a persisted farmer and returns a verifiable bearer token', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 'user_123',
      email: data.email,
      name: data.name,
      role: data.role,
      passwordHash: data.passwordHash,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    }));

    const result = await service.register({
      email: ' Farmer@Example.com ',
      password: 'StrongPassword123',
      name: 'Budi',
    });

    expect(result.user.email).toBe('farmer@example.com');
    expect(result.user.role).toBe('FARMER');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'farmer@example.com',
          role: 'FARMER',
        }),
      }),
    );
    await expect(jwtService.verifyAsync(result.accessToken)).resolves.toMatchObject({
      sub: 'user_123',
      role: 'FARMER',
    });
  });

  it('rejects duplicate email registration', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(
      service.register({
        email: 'existing@example.com',
        password: 'StrongPassword123',
      }),
    ).rejects.toThrow('already exists');
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('logs in persisted users with the right password', async () => {
    const passwordHash = '$2a$10$fake';
    const user = {
      id: 'user_456',
      email: 'analyst@example.com',
      name: null,
      role: 'ANALYST',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.user.findUnique.mockResolvedValue(user);
    const bcrypt = await import('bcryptjs');
    user.passwordHash = await bcrypt.hash('StrongPassword123', 4);

    const result = await service.login({
      email: 'ANALYST@example.com',
      password: 'StrongPassword123',
    });

    expect(result.user.email).toBe(user.email);
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'analyst@example.com' },
    });
  });

  it('rejects invalid credentials and users without a password hash', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'nobody@example.com', password: 'wrong-password' }),
    ).rejects.toThrow('Invalid email or password');

    prisma.user.findUnique.mockResolvedValue({
      id: 'legacy',
      email: 'legacy@example.com',
      passwordHash: null,
    });
    await expect(
      service.login({ email: 'legacy@example.com', password: 'password123' }),
    ).rejects.toThrow('Invalid email or password');
  });
});
