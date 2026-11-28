import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export const MENU_SORT_FIELDS = [
  'id',
  'nombre',
  'precio',
  'categoria',
  'sede',
] as const;

export type MenuSortField = (typeof MENU_SORT_FIELDS)[number];
export type SortOrder = 'ASC' | 'DESC';

export class FindMenuQueryDto {
  @ApiPropertyOptional({ description: 'Búsqueda parcial (ILIKE) en nombre, categoría y descripción', example: 'hamburguesa' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Hamburguesas' })
  @IsOptional()
  @IsString()
  categoria?: string;

  @ApiPropertyOptional({ example: 'Manta' })
  @IsOptional()
  @IsString()
  sede?: string;

  @ApiPropertyOptional({ example: 1, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrecio?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrecio?: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @ApiPropertyOptional({ enum: MENU_SORT_FIELDS, default: 'id' })
  @IsOptional()
  @IsIn(MENU_SORT_FIELDS)
  sortBy: MenuSortField = 'id';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order: SortOrder = 'ASC';
}
