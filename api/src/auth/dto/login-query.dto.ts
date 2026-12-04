import { IsNotEmpty, IsString } from 'class-validator';

export class LoginQueryDto {
  @IsString()
  @IsNotEmpty({ message: 'username es obligatorio' })
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'password es obligatorio' })
  password!: string;
}
