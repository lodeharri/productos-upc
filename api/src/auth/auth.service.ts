import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtTokenService } from './jwt.service';
import { PasswordService } from './password.service';
import {
  RefreshTokenMeta,
  RefreshTokenService,
} from './refresh-token.service';

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

export interface AuthResult {
  user: SessionUser;
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtTokenService,
    private readonly password: PasswordService,
    private readonly refresh: RefreshTokenService,
  ) {}

  async login(
    username: string,
    password: string,
    meta: RefreshTokenMeta = {},
  ): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({
      where: { username: username.trim() },
    });

    const passwordMatches = user
      ? await this.password.verify(password, user.password)
      : false;

    // Same message for unknown user and wrong password: no user enumeration.
    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.createSession(user, meta);
  }

  async refreshSession(
    token: string,
    meta: RefreshTokenMeta = {},
  ): Promise<AuthResult> {
    const rotated = await this.refresh.rotate(token, meta);
    if (!rotated) {
      throw new UnauthorizedException('Sesión expirada o inválida');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: rotated.userId },
    });
    if (!user) {
      await this.refresh.revokeAllForUser(rotated.userId);
      throw new UnauthorizedException('Sesión expirada o inválida');
    }

    const accessToken = this.jwt.sign({
      sub: user.id,
      username: user.username,
      role: user.role,
    });

    return {
      user: { id: user.id, username: user.username, role: user.role },
      accessToken,
      refreshToken: rotated.token,
      refreshExpiresAt: rotated.expiresAt,
    };
  }

  async logout(token?: string): Promise<void> {
    if (token) {
      await this.refresh.revoke(token);
    }
  }

  private async createSession(
    user: { id: number; username: string; role: Role },
    meta: RefreshTokenMeta,
  ): Promise<AuthResult> {
    const accessToken = this.jwt.sign({
      sub: user.id,
      username: user.username,
      role: user.role,
    });
    const refresh = await this.refresh.issue(user.id, meta);

    return {
      user: { id: user.id, username: user.username, role: user.role },
      accessToken,
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
    };
  }
}
