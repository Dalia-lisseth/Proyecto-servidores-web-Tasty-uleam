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
import { assertDuenioOAdmin } from '../common/utils/ownership';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { LoginUsuarioDto } from './dto/login-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UsuariosService } from './usuarios.service';

@ApiTags('Usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar un cliente',
    description: 'Público. Siempre crea una cuenta con rol "cliente".',
  })
  @ApiResponse({ status: 201, description: 'Usuario creado (sin contraseña)' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o contraseñas distintas' })
  @ApiResponse({ status: 409, description: 'El correo ya está registrado' })
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(createUsuarioDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión y obtener el JWT' })
  @ApiBody({
    type: LoginUsuarioDto,
    examples: {
      cliente: { value: { email: 'karla@ejemplo.com', password: 'clave-segura' } },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Devuelve access_token (payload: sub, email, rol; vigencia 24 h) y el usuario',
  })
  @ApiResponse({ status: 401, description: 'Credenciales incorrectas o cuenta desactivada' })
  login(@Body() loginUsuarioDto: LoginUsuarioDto) {
    return this.usuariosService.login(loginUsuarioDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar usuarios (solo admin)' })
  @ApiResponse({ status: 200, description: 'Listado sin contraseñas' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'Requiere rol admin' })
  findAll() {
    return this.usuariosService.findAll();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Consultar un usuario (admin o el propio usuario)' })
  @ApiResponse({ status: 200, description: 'Usuario sin contraseña' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No es tu cuenta' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ) {
    assertDuenioOAdmin(id, actor, 'Solo puedes consultar tu propia cuenta');
    return this.usuariosService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Actualizar un usuario (admin o el propio usuario)',
    description: 'El rol no se puede modificar por esta vía.',
  })
  @ApiResponse({ status: 200, description: 'Usuario actualizado' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No es tu cuenta' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
    @CurrentUser() actor: AuthUser,
  ) {
    assertDuenioOAdmin(id, actor, 'Solo puedes modificar tu propia cuenta');
    return this.usuariosService.update(id, updateUsuarioDto);
  }

  @Delete(':id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN, Rol.CLIENTE)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar un usuario (admin o el propio usuario)' })
  @ApiResponse({ status: 200, description: 'Usuario eliminado' })
  @ApiResponse({ status: 401, description: 'Token ausente o inválido' })
  @ApiResponse({ status: 403, description: 'No es tu cuenta' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: AuthUser,
  ) {
    assertDuenioOAdmin(id, actor, 'Solo puedes eliminar tu propia cuenta');
    return this.usuariosService.remove(id);
  }
}
