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
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import type { AuthUser } from '../common/types/auth-user';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { Reserva } from './entities/reserva.entity';
import { ReservasService } from './reservas.service';

@ApiTags('Reservas')
@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Post()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Registrar una reserva (público)',
    description:
      'Puede ser anónima (sin usuarioId). Para asociarla a una cuenta se requiere su JWT; solo el admin puede asociarla a otra cuenta.',
  })
  @ApiBody({
    type: CreateReservaDto,
    examples: {
      anonima: {
        value: {
          nombre: 'Karla',
          email: 'karla@ejemplo.com',
          fechaReserva: '2026-12-05',
          sede: 'Manta',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Reserva creada en estado pendiente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido al asociar una cuenta' })
  @ApiResponse({ status: 403, description: 'No puedes asociar la reserva a otra cuenta' })
  @ApiResponse({ status: 404, description: 'Usuario inexistente' })
  create(
    @Body() createReservaDto: CreateReservaDto,
    @CurrentUser() actor: AuthUser | undefined,
  ): Promise<Reserva> {
    return this.reservasService.create(createReservaDto, actor);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar todas las reservas (solo admin)' })
  @ApiResponse({ status: 200, description: 'Listado de reservas' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  findAll(): Promise<Reserva[]> {
    return this.reservasService.findAll();
  }

  // Debe declararse antes de ":id"
  @Get('mias')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar las reservas del usuario autenticado' })
  @ApiResponse({ status: 200, description: 'Reservas propias' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  findMias(@CurrentUser() actor: AuthUser): Promise<Reserva[]> {
    return this.reservasService.findMias(actor);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Consultar una reserva (admin o su dueño)' })
  @ApiResponse({ status: 200, description: 'Reserva' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'La reserva es de otro usuario o es anónima' })
  @ApiResponse({ status: 404, description: 'Reserva no encontrada' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ): Promise<Reserva> {
    return this.reservasService.findOne(id, actor);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Actualizar una reserva (admin o su dueño)',
    description: 'Un cliente solo puede cambiar el estado a "cancelada".',
  })
  @ApiResponse({ status: 200, description: 'Reserva actualizada' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No eres el dueño o la regla de estado lo impide' })
  @ApiResponse({ status: 404, description: 'Reserva no encontrada' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateReservaDto: UpdateReservaDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<Reserva> {
    return this.reservasService.update(id, updateReservaDto, actor);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar una reserva (admin o su dueño)' })
  @ApiResponse({ status: 200, description: 'Reserva eliminada' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No eres el dueño' })
  @ApiResponse({ status: 404, description: 'Reserva no encontrada' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ): Promise<void> {
    return this.reservasService.remove(id, actor);
  }
}
