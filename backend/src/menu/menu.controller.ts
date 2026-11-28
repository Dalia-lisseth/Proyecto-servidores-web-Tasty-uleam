import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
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
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { FindMenuQueryDto } from './dto/find-menu-query.dto';
import { MenuItem } from './entities/menu-item.entity';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuService } from './menu.service';

@ApiTags('Menú')
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Crear un producto del menú (solo admin)' })
  @ApiBody({
    type: CreateMenuItemDto,
    examples: {
      hamburguesa: {
        value: {
          nombre: 'Hamburguesa Tasty',
          precio: 5.99,
          categoria: 'Hamburguesas',
          sede: 'Manta',
          descripcion: 'Hamburguesa con carne, queso y vegetales',
          ingredientes: 'Carne, queso, lechuga y tomate',
          imagen: 'hamburguesa.jpg',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Producto creado' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  create(@Body() createMenuItemDto: CreateMenuItemDto): Promise<MenuItem> {
    return this.menuService.create(createMenuItemDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Catálogo con búsqueda, filtros, ordenamiento y paginación',
    description: 'Público. Devuelve { data, meta } con page, limit, total, totalPages, hasNext y hasPrevious.',
  })
  @ApiResponse({ status: 200, description: 'Página de productos con metadatos' })
  @ApiResponse({ status: 400, description: 'Parámetros de consulta inválidos' })
  findAll(@Query() query: FindMenuQueryDto) {
    return this.menuService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un producto (público)' })
  @ApiResponse({ status: 200, description: 'Producto' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<MenuItem> {
    return this.menuService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Actualizar un producto (solo admin)' })
  @ApiResponse({ status: 200, description: 'Producto actualizado' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMenuItemDto: UpdateMenuItemDto,
  ): Promise<MenuItem> {
    return this.menuService.update(id, updateMenuItemDto);
  }

  @Delete(':id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar un producto (solo admin)' })
  @ApiResponse({ status: 200, description: 'Producto eliminado' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.menuService.remove(id);
  }
}
