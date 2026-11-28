import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { ESTADOS_PEDIDO } from '../entities/pedido.entity';
import type { EstadoPedido } from '../entities/pedido.entity';

export class CreatePedidoDto {
  @ApiProperty({ example: 1, description: 'Un cliente solo puede usar su propio id' })
  @IsInt()
  @IsPositive()
  usuarioId: number;

  @ApiProperty({ example: 'Manta' })
  @IsString()
  @IsNotEmpty()
  sede: string;

  @ApiProperty({ example: [1, 2], description: 'Ids de MenuItem. El total lo calcula el servidor.' })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  itemIds: number[];

  @ApiPropertyOptional({
    enum: ESTADOS_PEDIDO,
    description: 'Solo lo respeta si quien crea es admin; un cliente siempre crea "pendiente".',
  })
  @IsOptional()
  @IsIn(ESTADOS_PEDIDO)
  estado?: EstadoPedido;
}
