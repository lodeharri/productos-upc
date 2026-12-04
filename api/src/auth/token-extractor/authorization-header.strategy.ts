import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { TokenExtractionStrategy } from './token-extraction.strategy';

@Injectable()
export class AuthorizationHeaderStrategy implements TokenExtractionStrategy {
  readonly kind = 'header' as const;

  extract(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) return null;

    const [type, token] = header.split(' ');
    if (type?.toLowerCase() !== 'bearer' || !token) return null;

    return token;
  }
}
