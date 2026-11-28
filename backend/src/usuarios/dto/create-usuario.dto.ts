import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

/** No incluye "rol": el registro público siempre crea clientes. */
export class CreateUsuarioDto {
  @ApiProperty({ example: 'Karla' })
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @ApiProperty({ example: 'Andrade' })
  @IsString()
  @IsNotEmpty()
  apellido: string;

  @ApiProperty({ example: 'karla@ejemplo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '0991234567' })
  @IsString()
  @IsNotEmpty()
  telefono: string;

  @ApiProperty({ example: 'clave-segura', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: 'clave-segura', minLength: 6 })
  @IsString()
  @MinLength(6)
  confirmPassword: string;

  @ApiPropertyOptional({ example: '2000-05-20' })
  @IsOptional()
  @IsDateString()
  fechaNacimiento?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  newsletter?: boolean;
}
