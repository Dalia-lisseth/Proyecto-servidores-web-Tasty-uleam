import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Rol } from '../common/enums/rol.enum';
import type { AuthUser } from '../common/types/auth-user';
import { assertDuenioOAdmin } from '../common/utils/ownership';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { MenuItem } from '../menu/entities/menu-item.entity';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { UpdatePedidoDto } from './dto/update-pedido.dto';
import { Pedido } from './entities/pedido.entity';

const redondear = (valor: number) => Math.round(valor * 100) / 100;

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidosRepository: Repository<Pedido>,
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
    @InjectRepository(MenuItem)
    private readonly menuRepository: Repository<MenuItem>,
  ) {}

  async create(createPedidoDto: CreatePedidoDto, actor: AuthUser): Promise<Pedido> {
    const { usuarioId, itemIds, estado, sede } = createPedidoDto;
    const esAdmin = actor.rol === Rol.ADMIN;

    // Regla: un cliente solo crea pedidos a su propio nombre
    if (!esAdmin && usuarioId !== actor.sub) {
      throw new ForbiddenException(
        'No puedes crear pedidos a nombre de otro usuario',
      );
    }

    const usuario = await this.usuariosRepository.findOneBy({
      id: usuarioId,
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const items = await this.menuRepository.findBy({ id: In(itemIds) });

    if (items.length !== itemIds.length) {
      throw new NotFoundException('Uno o más productos del menú no existen');
    }

    // Regla: el total lo calcula el servidor, nunca el cliente
    const total = redondear(
      items.reduce((suma, item) => suma + Number(item.precio), 0),
    );

    const pedido = this.pedidosRepository.create({
      sede,
      // Regla: un cliente siempre crea pedidos "pendiente"
      estado: esAdmin ? (estado ?? 'pendiente') : 'pendiente',
      fecha: new Date().toISOString().slice(0, 10),
      usuario,
      usuarioId: usuario.id,
      items,
      total,
    });

    return this.pedidosRepository.save(pedido);
  }

  async findAll(): Promise<Pedido[]> {
    return this.pedidosRepository.find({ order: { id: 'ASC' } });
  }

  async findMios(actor: AuthUser): Promise<Pedido[]> {
    return this.pedidosRepository.find({
      where: { usuarioId: actor.sub },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number, actor: AuthUser): Promise<Pedido> {
    const pedido = await this.pedidosRepository.findOneBy({ id });

    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }

    assertDuenioOAdmin(
      pedido.usuarioId,
      actor,
      'Solo puedes consultar tus propios pedidos',
    );

    return pedido;
  }

  async update(
    id: number,
    updatePedidoDto: UpdatePedidoDto,
    actor: AuthUser,
  ): Promise<Pedido> {
    const pedido = await this.findOne(id, actor);
    const { usuarioId, itemIds, estado, sede } = updatePedidoDto;

    if (actor.rol !== Rol.ADMIN) {
      if (pedido.estado !== 'pendiente') {
        throw new ForbiddenException(
          'Solo puedes modificar pedidos que están pendientes',
        );
      }
      if (usuarioId !== undefined && usuarioId !== actor.sub) {
        throw new ForbiddenException(
          'No puedes reasignar el pedido a otro usuario',
        );
      }
      if (estado !== undefined && estado !== 'cancelado') {
        throw new ForbiddenException(
          'Un cliente solo puede cambiar el estado a "cancelado"',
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

      pedido.usuario = usuario;
      pedido.usuarioId = usuario.id;
    }

    if (itemIds !== undefined) {
      const items = await this.menuRepository.findBy({ id: In(itemIds) });

      if (items.length !== itemIds.length) {
        throw new NotFoundException(
          'Uno o más productos del menú no existen',
        );
      }

      pedido.items = items;
      pedido.total = redondear(
        items.reduce((suma, item) => suma + Number(item.precio), 0),
      );
    }

    if (sede !== undefined) {
      pedido.sede = sede;
    }

    if (estado !== undefined) {
      pedido.estado = estado;
    }

    return this.pedidosRepository.save(pedido);
  }

  async remove(id: number, actor: AuthUser): Promise<void> {
    const pedido = await this.findOne(id, actor);

    if (actor.rol !== Rol.ADMIN && pedido.estado !== 'pendiente') {
      throw new ForbiddenException(
        'Solo puedes eliminar pedidos que están pendientes',
      );
    }

    await this.pedidosRepository.remove(pedido);
  }
}
