import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { TokenExtractionStrategy } from './token-extraction.strategy';

@Injectable()
export class BodyTokenStrategy implements TokenExtractionStrategy {
  readonly kind = 'body' as const;

  extract(request: Request): string | null {
    const body = request.body as Record<string, unknown> | undefined;
    const token = body?.token;
    return typeof token === 'string' && token.trim().length > 0
      ? token.trim()
      : null;
  }
}
