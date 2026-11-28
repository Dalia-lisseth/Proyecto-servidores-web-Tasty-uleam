import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import type { AuthUser } from '../common/types/auth-user';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { UpdatePedidoDto } from './dto/update-pedido.dto';
import { Pedido } from './entities/pedido.entity';
import { PedidosService } from './pedidos.service';

@ApiTags('Pedidos')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Post()
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiOperation({
    summary: 'Crear un pedido',
    description:
      'Valida usuario e ítems y calcula el total en el servidor. Un cliente solo puede crear pedidos a su nombre.',
  })
  @ApiBody({
    type: CreatePedidoDto,
    examples: { basico: { value: { usuarioId: 1, sede: 'Manta', itemIds: [1, 2] } } },
  })
  @ApiResponse({ status: 201, description: 'Pedido creado con usuario e items' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Pedido a nombre de otro usuario' })
  @ApiResponse({ status: 404, description: 'Usuario o producto inexistente' })
  create(
    @Body() createPedidoDto: CreatePedidoDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<Pedido> {
    return this.pedidosService.create(createPedidoDto, actor);
  }

  @Get()
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Listar todos los pedidos (solo admin)' })
  @ApiResponse({ status: 200, description: 'Listado con usuario e items' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  findAll(): Promise<Pedido[]> {
    return this.pedidosService.findAll();
  }

  // Debe declararse antes de ":id" para que "mios" no se interprete como id
  @Get('mios')
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiOperation({ summary: 'Listar los pedidos del usuario autenticado' })
  @ApiResponse({ status: 200, description: 'Pedidos propios' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  findMios(@CurrentUser() actor: AuthUser): Promise<Pedido[]> {
    return this.pedidosService.findMios(actor);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiOperation({ summary: 'Consultar un pedido (admin o su dueño)' })
  @ApiResponse({ status: 200, description: 'Pedido' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'El pedido es de otro usuario' })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ): Promise<Pedido> {
    return this.pedidosService.findOne(id, actor);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiOperation({
    summary: 'Actualizar un pedido (admin o su dueño)',
    description:
      'Un cliente solo puede modificar pedidos pendientes y solo puede pasar el estado a "cancelado".',
  })
  @ApiResponse({ status: 200, description: 'Pedido actualizado' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No eres el dueño o la regla de estado lo impide' })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePedidoDto: UpdatePedidoDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<Pedido> {
    return this.pedidosService.update(id, updatePedidoDto, actor);
  }

  @Delete(':id')
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiOperation({
    summary: 'Eliminar un pedido (admin o su dueño)',
    description: 'Un cliente solo puede eliminar pedidos pendientes.',
  })
  @ApiResponse({ status: 200, description: 'Pedido eliminado' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No eres el dueño o el pedido ya no está pendiente' })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ): Promise<void> {
    return this.pedidosService.remove(id, actor);
  }
}
