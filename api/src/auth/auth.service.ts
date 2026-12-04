import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtTokenService } from './jwt.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtTokenService,
  ) {}

  async login(username: string, password: string, secret: string) {
    if (!secret) {
      throw new BadRequestException(
        'El header X-Jwt-Secret es obligatorio para firmar el token',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { username } });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.password !== password) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }

    const accessToken = this.jwt.sign(
      { sub: user.id, username: user.username, role: user.role },
      secret,
    );

    return { accessToken };
  }
}
