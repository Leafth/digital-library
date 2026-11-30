import { SetMetadata } from '@nestjs/common';

import type { PerfilUsuario } from '../../../../domain/enums/perfil-usuario.enum.js';

export const ROLES_KEY = 'auth:roles';

export const Roles = (...roles: PerfilUsuario[]) => SetMetadata(ROLES_KEY, roles);
