import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateMenuItemDto {
  @ApiProperty({ example: 'Hamburguesa Tasty' })
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @ApiProperty({ example: 5.99 })
  @IsNumber()
  precio: number;

  @ApiProperty({ example: 'Hamburguesas' })
  @IsString()
  @IsNotEmpty()
  categoria: string;

  @ApiProperty({ example: 'Manta' })
  @IsString()
  @IsNotEmpty()
  sede: string;

  @ApiProperty({ example: 'Hamburguesa con carne, queso y vegetales' })
  @IsString()
  @IsNotEmpty()
  descripcion: string;

  @ApiPropertyOptional({ example: 'Carne, queso, lechuga y tomate' })
  @IsOptional()
  @IsString()
  ingredientes?: string;

  @ApiPropertyOptional({ example: 'hamburguesa.jpg' })
  @IsOptional()
  @IsString()
  imagen?: string;
}
