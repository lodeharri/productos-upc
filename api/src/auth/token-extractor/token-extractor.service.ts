import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { AuthorizationHeaderStrategy } from './authorization-header.strategy';
import { BodyTokenStrategy } from './body-token.strategy';

@Injectable()
export class TokenExtractor {
  constructor(
    private readonly headerStrategy: AuthorizationHeaderStrategy,
    private readonly bodyStrategy: BodyTokenStrategy,
  ) {}

  extract(request: Request): string | null {
    // El contrato pide header en GET y body en mutaciones. Para el borrado
    // (GET /products/:id/delete) se tolera cualquiera de los dos.
    const preferred =
      request.method === 'GET'
        ? [this.headerStrategy, this.bodyStrategy]
        : [this.bodyStrategy, this.headerStrategy];

    for (const strategy of preferred) {
      const token = strategy.extract(request);
      if (token) return token;
    }

    return null;
  }
}
