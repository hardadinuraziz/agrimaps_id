import { NotFoundException } from '@nestjs/common';
import { UserRole } from '../prisma/prisma.types.js';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      user: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    service = new UsersService(prisma as any);
  });

  it('should return all users with farms ordered newest first', async () => {
    const users = [{ id: '1', name: 'Alice', farms: [] }];
    prisma.user.findMany.mockResolvedValue(users);

    await expect(service.findAll()).resolves.toEqual(users);
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        farms: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('should throw when a user is not found by id', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(NotFoundException);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'missing-id' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        farms: true,
      },
    });
  });

  it('should create a user with the default farmer role', async () => {
    const createdUser = {
      id: '2',
      name: 'Bob',
      email: 'bob@example.com',
      role: UserRole.FARMER,
      farms: [],
    };
    prisma.user.create.mockResolvedValue(createdUser);

    await expect(
      service.create({
        name: 'Bob',
        email: 'bob@example.com',
        role: UserRole.FARMER,
      }),
    ).resolves.toEqual(createdUser);

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: 'Bob',
        email: 'bob@example.com',
        role: UserRole.FARMER,
      },
      select: expect.objectContaining({ id: true, farms: true }),
    });
  });
});
