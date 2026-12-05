import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'username es obligatorio' })
  @MaxLength(254)
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'password es obligatorio' })
  @MaxLength(200)
  password!: string;
}
