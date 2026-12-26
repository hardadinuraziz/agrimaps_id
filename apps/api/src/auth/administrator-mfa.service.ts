import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AdministratorMfaService {
  constructor(private readonly prisma: PrismaService) {}

  async setupMfa(userId: string) {
    const existing = await this.prisma.administratorMfa.findUnique({
      where: { userId },
    });
    if (existing?.isEnabled) {
      throw new BadRequestException('MFA is already enabled for this user.');
    }

    const secret = crypto.randomBytes(20).toString('base64');
    const recoveryCodes = Array.from({ length: 8 }, () =>
      crypto.randomBytes(4).toString('hex'),
    );

    if (existing) {
      return this.prisma.administratorMfa.update({
        where: { userId },
        data: {
          secret,
          recoveryCodes,
          isEnabled: false,
          lastVerifiedAt: null,
        },
      });
    }

    return this.prisma.administratorMfa.create({
      data: {
        userId,
        secret,
        recoveryCodes,
        isEnabled: false,
      },
    });
  }

  async enableMfa(userId: string, token: string) {
    const mfa = await this.prisma.administratorMfa.findUnique({
      where: { userId },
    });
    if (!mfa) throw new NotFoundException('MFA setup not found.');
    if (mfa.isEnabled) {
      throw new BadRequestException('MFA is already enabled.');
    }

    // Verify the token (simple TOTP-like validation)
    const isValid = this.verifyTotpToken(mfa.secret, token);
    if (!isValid) {
      throw new BadRequestException('Invalid verification token.');
    }

    return this.prisma.administratorMfa.update({
      where: { userId },
      data: { isEnabled: true, lastVerifiedAt: new Date() },
    });
  }

  async disableMfa(userId: string, actorId: string) {
    if (actorId !== userId) {
      throw new BadRequestException('You can only disable your own MFA.');
    }

    const mfa = await this.prisma.administratorMfa.findUnique({
      where: { userId },
    });
    if (!mfa || !mfa.isEnabled) {
      throw new NotFoundException('MFA is not enabled for this user.');
    }

    return this.prisma.administratorMfa.update({
      where: { userId },
      data: { isEnabled: false },
    });
  }

  async verifyMfa(userId: string, token: string) {
    const mfa = await this.prisma.administratorMfa.findUnique({
      where: { userId },
    });
    if (!mfa || !mfa.isEnabled) {
      return { required: false, valid: true };
    }

    const isValid = this.verifyTotpToken(mfa.secret, token);
    if (!isValid) {
      return { required: true, valid: false };
    }

    await this.prisma.administratorMfa.update({
      where: { userId },
      data: { lastVerifiedAt: new Date() },
    });

    return { required: true, valid: true };
  }

  async getMfaStatus(userId: string) {
    const mfa = await this.prisma.administratorMfa.findUnique({
      where: { userId },
      select: {
        isEnabled: true,
        lastVerifiedAt: true,
        createdAt: true,
      },
    });
    return {
      enabled: !!mfa?.isEnabled,
      lastVerifiedAt: mfa?.lastVerifiedAt ?? null,
      recoveryCodeCount: mfa?.recoveryCodes.length ?? 0,
    };
  }

  private verifyTotpToken(secret: string, token: string): boolean {
    // Simple time-based OTP verification (6-digit, 30-second windows)
    const now = Math.floor(Date.now() / 1000 / 30);
    const expected = this.generateTotp(secret, now);
    const previous = this.generateTotp(secret, now - 1);
    const next = this.generateTotp(secret, now + 1);
    return token === expected || token === previous || token === next;
  }

  private generateTotp(secret: string, timeStep: number): string {
    // Simplified TOTP using HMAC-SHA256
    const key = Buffer.from(secret, 'base64');
    const msg = Buffer.alloc(8);
    for (let i = 7; i >= 0; i--) {
      msg[i] = timeStep & 0xff;
      timeStep /= 256;
    }

    // Use crypto for HMAC
    const hmac = require('crypto').createHmac('sha256', key).update(msg).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    const otp = binary % 1000000;
    return otp.toString().padStart(6, '0');
  }
}
