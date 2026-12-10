import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rol } from '../common/enums/rol.enum';
import type { AuthUser } from '../common/types/auth-user';
import { assertDuenioOAdmin } from '../common/utils/ownership';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { Reserva } from './entities/reserva.entity';

@Injectable()
export class ReservasService {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservasRepository: Repository<Reserva>,
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
  ) {}

  async create(
    createReservaDto: CreateReservaDto,
    actor?: AuthUser,
  ): Promise<Reserva> {
    const { usuarioId, estado, ...datosReserva } = createReservaDto;

    let usuario: Usuario | undefined;

    if (usuarioId !== undefined) {
      if (!actor) {
        throw new UnauthorizedException(
          'Debes iniciar sesión para asociar la reserva a una cuenta',
        );
      }

      assertDuenioOAdmin(
        usuarioId,
        actor,
        'Solo puedes asociar la reserva a tu propia cuenta',
      );

      const usuarioEncontrado = await this.usuariosRepository.findOneBy({
        id: usuarioId,
      });

      if (!usuarioEncontrado) {
        throw new NotFoundException('Usuario no encontrado');
      }

      usuario = usuarioEncontrado;
    }

    const reserva = this.reservasRepository.create({
      ...datosReserva,
      estado: estado ?? 'pendiente',
      ...(usuario ? { usuario, usuarioId: usuario.id } : {}),
    });

    return this.reservasRepository.save(reserva);
  }

  async findAll(): Promise<Reserva[]> {
    return this.reservasRepository.find({ order: { id: 'ASC' } });
  }

  async findMias(actor: AuthUser): Promise<Reserva[]> {
    return this.reservasRepository.find({
      where: { usuarioId: actor.sub },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number, actor: AuthUser): Promise<Reserva> {
    const reserva = await this.reservasRepository.findOneBy({ id });

    if (!reserva) {
      throw new NotFoundException('Reserva no encontrada');
    }

    // Una reserva anónima (usuarioId null) solo la gestiona un admin
    assertDuenioOAdmin(
      reserva.usuarioId,
      actor,
      'Solo puedes consultar tus propias reservas',
    );

    return reserva;
  }

  async update(
    id: number,
    updateReservaDto: UpdateReservaDto,
    actor: AuthUser,
  ): Promise<Reserva> {
    const reserva = await this.findOne(id, actor);
    const { usuarioId, ...datosReserva } = updateReservaDto;

    if (actor.rol !== Rol.ADMIN) {
      if (usuarioId !== undefined && usuarioId !== actor.sub) {
        throw new ForbiddenException(
          'No puedes reasignar la reserva a otro usuario',
        );
      }
      if (
        datosReserva.estado !== undefined &&
        datosReserva.estado !== 'cancelada'
      ) {
        throw new ForbiddenException(
          'Un cliente solo puede cambiar el estado a "cancelada"',
        );
      }
    }

    if (usuarioId !== undefined) {
      const usuario = await this.usuariosRepository.findOneBy({
        id: usuarioId,
      });

      if (!usuario) {
        throw new NotFoundException('Usuario no encontrado');
      }

      reserva.usuario = usuario;
      reserva.usuarioId = usuario.id;
    }

    Object.assign(reserva, datosReserva);

    return this.reservasRepository.save(reserva);
  }

  async remove(id: number, actor: AuthUser): Promise<void> {
    const reserva = await this.findOne(id, actor);

    await this.reservasRepository.remove(reserva);
  }
}