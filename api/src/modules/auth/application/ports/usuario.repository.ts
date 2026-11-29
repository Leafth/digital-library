import { Usuario } from '../../domain/entities/usuario.entity.js';

export const USUARIO_REPOSITORY = Symbol('UsuarioRepository');

export interface UsuarioRepository {
  buscarPorEmail(email: string): Promise<Usuario | null>;

  buscarPorId(id: string): Promise<Usuario | null>;
}
