import { Request } from 'express';

export interface TokenExtractionStrategy {
  readonly kind: 'header' | 'body';
  extract(request: Request): string | null;
}
