import {
  Leitor as LeitorRegistro,
  Usuario as UsuarioRegistro,
} from '../../../../../../generated/prisma/client.js';
import { Leitor } from '../../../../domain/entities/leitor.entity.js';
import { SituacaoLeitor } from '../../../../domain/enums/situacao-leitor.enum.js';

export type LeitorPersistencia = Pick<LeitorRegistro, 'id' | 'situacao'> & {
  usuario: Pick<UsuarioRegistro, 'nome' | 'email'>;
};

export class LeitorMapper {
  static paraDominio(registro: LeitorPersistencia): Leitor {
    return new Leitor({
      id: registro.id,
      nome: registro.usuario.nome,
      email: registro.usuario.email,
      situacao: SituacaoLeitor[registro.situacao],
    });
  }
}
