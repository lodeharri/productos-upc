import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { REFRESH_COOKIE } from './auth.constants';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtPayload } from './jwt.service';
import { LoginRateLimiter } from './login-rate-limiter';
import {
  clearSessionCookies,
  isSecureRequest,
  readCookie,
  setSessionCookies,
} from './session-cookies';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginRateLimiter,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const key = `${request.ip}|${dto.username.trim().toLowerCase()}`;
    this.limiter.assertAllowed(key);
    this.limiter.register(key);

    const result = await this.auth.login(
      dto.username,
      dto.password,
      this.meta(request),
    );
    this.limiter.reset(key);

    setSessionCookies(
      response,
      result.accessToken,
      result.refreshToken,
      isSecureRequest(request),
    );

    return { user: result.user };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readCookie(request, REFRESH_COOKIE);
    if (!token) {
      throw new UnauthorizedException('Sesión no iniciada');
    }

    const result = await this.auth.refreshSession(token, this.meta(request));

    setSessionCookies(
      response,
      result.accessToken,
      result.refreshToken,
      isSecureRequest(request),
    );

    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(readCookie(request, REFRESH_COOKIE) ?? undefined);
    clearSessionCookies(response, isSecureRequest(request));
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: JwtPayload) {
    return {
      user: { id: user.sub, username: user.username, role: user.role },
    };
  }

  private meta(request: Request) {
    return {
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    };
  }
}
