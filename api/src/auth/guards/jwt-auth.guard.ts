import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { ACCESS_COOKIE } from '../auth.constants';
import { JwtPayload, JwtTokenService } from '../jwt.service';
import { readCookie } from '../session-cookies';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtTokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const token =
      readCookie(request, ACCESS_COOKIE) ?? this.fromAuthorizationHeader(request);

    if (!token) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    request.user = this.jwt.verify(token);
    return true;
  }

  private fromAuthorizationHeader(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) return null;

    const [type, token] = header.split(' ');
    if (type?.toLowerCase() !== 'bearer' || !token) return null;
    return token;
  }
}
