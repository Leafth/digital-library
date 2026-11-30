import { Injectable } from '@nestjs/common';
import { Usuario as UsuarioRegistro } from '../../../../../generated/prisma/client.js';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { UsuarioRepositoryPort } from '../../../application/ports/usuario.repository.port.js';
import { Usuario } from '../../../domain/entities/usuario.entity.js';
import { PerfilUsuario } from '../../../domain/enums/perfil-usuario.enum.js';

@Injectable()
export class PrismaUsuarioRepository implements UsuarioRepositoryPort {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const registro = await this.contexto.cliente.usuario.findUnique({
      where: { email },
    });

    return registro ? this.paraDominio(registro) : null;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    const registro = await this.contexto.cliente.usuario.findUnique({
      where: { id },
    });

    return registro ? this.paraDominio(registro) : null;
  }

  private paraDominio(registro: UsuarioRegistro): Usuario {
    return new Usuario({
      id: registro.id,
      nome: registro.nome,
      email: registro.email,
      senhaHash: registro.senhaHash,
      perfil: PerfilUsuario[registro.perfil],
    });
  }
}
