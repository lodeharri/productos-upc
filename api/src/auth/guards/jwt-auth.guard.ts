import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtPayload, JwtTokenService } from '../jwt.service';
import { TokenExtractor } from '../token-extractor/token-extractor.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokenExtractor: TokenExtractor,
    private readonly jwt: JwtTokenService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const secretHeader = request.headers['x-jwt-secret'];
    const secret = Array.isArray(secretHeader) ? secretHeader[0] : secretHeader;

    if (!secret) {
      throw new UnauthorizedException('Falta el header X-Jwt-Secret');
    }

    const token = this.tokenExtractor.extract(request);
    if (!token) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    request.user = this.jwt.verify(token, secret);
    return true;
  }
}
