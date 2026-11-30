import { PerfilUsuario } from '../../domain/enums/perfil-usuario.enum.js';

export interface TokenPayload {
  sub: string;
  perfil: PerfilUsuario;
}

export interface TokenPort {
  gerar(payload: TokenPayload): Promise<string>;
}
