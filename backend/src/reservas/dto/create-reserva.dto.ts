import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { ESTADOS_RESERVA } from '../entities/reserva.entity';
import type { EstadoReserva } from '../entities/reserva.entity';

export class CreateReservaDto {
  @ApiProperty({ example: 'Karla Andrade' })
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @ApiProperty({ example: 'karla@ejemplo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '2026-12-05' })
  @IsDateString()
  fechaReserva: string;

  @ApiProperty({ example: 'Manta' })
  @IsString()
  @IsNotEmpty()
  sede: string;

  @ApiPropertyOptional({ enum: ESTADOS_RESERVA, default: 'pendiente' })
  @IsOptional()
  @IsIn(ESTADOS_RESERVA)
  estado?: EstadoReserva;

  @ApiPropertyOptional({ example: 1, description: 'Omitir para una reserva anónima' })
  @IsOptional()
  @IsInt()
  @IsPositive()
  usuarioId?: number;
}
