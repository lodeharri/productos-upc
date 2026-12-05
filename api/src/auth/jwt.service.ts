import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import { sign, verify } from 'jsonwebtoken';
import { ACCESS_TOKEN_TTL_MS } from './auth.constants';

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
}

const JWT_ALGORITHM = 'HS256';

@Injectable()
export class JwtTokenService {
  constructor(private readonly config: ConfigService) {}

  private getSecret(): string {
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret || secret.length < 32) {
      throw new Error(
        'JWT_SECRET debe estar definido y tener al menos 32 caracteres',
      );
    }
    return secret;
  }

  sign(payload: JwtPayload): string {
    return sign(
      { ...payload, typ: 'access' },
      this.getSecret(),
      {
        algorithm: JWT_ALGORITHM,
        expiresIn: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
      },
    );
  }

  verify(token: string): JwtPayload {
    try {
      const decoded = verify(token, this.getSecret(), {
        algorithms: [JWT_ALGORITHM],
      });

      if (
        typeof decoded === 'string' ||
        (decoded as Record<string, unknown>).typ !== 'access'
      ) {
        throw new Error('Payload inválido');
      }

      return decoded as unknown as JwtPayload;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }
}
