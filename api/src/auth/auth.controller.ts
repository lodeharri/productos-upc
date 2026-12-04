import { Controller, Get, Headers, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginQueryDto } from './dto/login-query.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('login')
  login(
    @Query() query: LoginQueryDto,
    @Headers('x-jwt-secret') secret?: string,
  ) {
    return this.auth.login(query.username, query.password, secret ?? '');
  }
}
