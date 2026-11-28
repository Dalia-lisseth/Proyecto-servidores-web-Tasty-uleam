import { Rol } from '../enums/rol.enum';

/** Payload del JWT que JwtAuthGuard deja en request.user */
export interface AuthUser {
  sub: number;
  email: string;
  rol: Rol;
}
