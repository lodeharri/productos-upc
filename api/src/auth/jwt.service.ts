import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { sign, verify } from 'jsonwebtoken';

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
}

@Injectable()
export class JwtTokenService {
  sign(payload: JwtPayload, secret: string): string {
    // Sin expiresIn: el contrato de la prueba exige un token que no expire.
    return sign(payload, secret, { algorithm: 'HS256' });
  }

  verify(token: string, secret: string): JwtPayload {
    try {
      const decoded = verify(token, secret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string') {
        throw new Error('Payload inválido');
      }
      return decoded as unknown as JwtPayload;
    } catch {
      throw new UnauthorizedException('Token inválido o secreto incorrecto');
    }
  }
}
