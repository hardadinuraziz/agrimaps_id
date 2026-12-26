import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRole } from '../prisma/prisma.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthTokenPayload } from './auth-request.js';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  private sanitizeUser(user: AuthUser) {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private isUniqueConstraintError(error: unknown) {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }

  private signPayload(user: AuthUser) {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return this.jwtService.sign(payload);
  }

  async register(dto: {
    email: string;
    password: string;
    name?: string;
  }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException('User with this email already exists');
    }

    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    let user: AuthUser;
    try {
      user = await this.prisma.user.create({
        data: {
          email,
          name: dto.name?.trim(),
          role: UserRole.FARMER,
          passwordHash: await bcrypt.hash(dto.password, 10),
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }

    return {
      accessToken: this.signPayload(user),
      user: this.sanitizeUser(user),
    };
  }

  async login(dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = (await this.prisma.user.findUnique({
      where: { email },
    })) as AuthUser | null;

    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      accessToken: this.signPayload(user),
      user: this.sanitizeUser(user),
    };
  }

  async validateUser(email: string, password: string) {
    const user = (await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    })) as AuthUser | null;
    if (!user?.passwordHash) {
      return null;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return null;
    }

    return this.sanitizeUser(user);
  }

  async me(userId: string) {
    const user = (await this.prisma.user.findUnique({
      where: { id: userId },
    })) as AuthUser | null;
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.sanitizeUser(user);
  }
}
