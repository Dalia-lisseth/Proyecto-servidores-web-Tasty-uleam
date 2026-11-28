import { ForbiddenException } from '@nestjs/common';
import { Rol } from '../enums/rol.enum';
import { AuthUser } from '../types/auth-user';

/**
 * Regla de propiedad: un admin opera sobre cualquier recurso;
 * un cliente solo sobre los que le pertenecen.
 */
export function assertDuenioOAdmin(
  duenioId: number | null | undefined,
  actor: AuthUser,
  mensaje = 'Solo puedes operar sobre tus propios recursos',
): void {
  if (actor.rol === Rol.ADMIN) {
    return;
  }

  if (duenioId == null || duenioId !== actor.sub) {
    throw new ForbiddenException(mensaje);
  }
}
