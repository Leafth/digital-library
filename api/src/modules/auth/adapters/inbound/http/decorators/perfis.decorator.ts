import { SetMetadata } from '@nestjs/common';

import type { PerfilUsuario } from '../../../../domain/enums/perfil-usuario.enum.js';

export const PERFIS_KEY = 'auth:perfis';

export const Perfis = (...perfis: PerfilUsuario[]) =>
  SetMetadata(PERFIS_KEY, perfis);
