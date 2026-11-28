import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginUsuarioDto {
  @ApiProperty({ example: 'karla@ejemplo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'clave-segura' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
