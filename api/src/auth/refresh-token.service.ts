import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { REFRESH_TOKEN_TTL_MS } from './auth.constants';
import { PrismaService } from '../prisma/prisma.service';

export interface RefreshTokenMeta {
  userAgent?: string;
  ip?: string;
}

export interface IssuedRefreshToken {
  token: string;
  expiresAt: Date;
}

@Injectable()
export class RefreshTokenService {
  constructor(private readonly prisma: PrismaService) {}

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async issue(
    userId: number,
    meta: RefreshTokenMeta = {},
  ): Promise<IssuedRefreshToken> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hash(token),
        userId,
        expiresAt,
        userAgent: meta.userAgent ?? null,
        ip: meta.ip ?? null,
      },
    });

    return { token, expiresAt };
  }

  async rotate(
    token: string,
    meta: RefreshTokenMeta = {},
  ): Promise<(IssuedRefreshToken & { userId: number }) | null> {
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(token) },
    });

    if (!existing) return null;

    // Reuse of a revoked token is treated as theft: revoke the whole family.
    if (existing.revokedAt) {
      await this.revokeAllForUser(existing.userId);
      return null;
    }

    if (existing.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
      return null;
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    const issued = await this.issue(existing.userId, meta);
    return { userId: existing.userId, ...issued };
  }

  async revoke(token: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: number): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
