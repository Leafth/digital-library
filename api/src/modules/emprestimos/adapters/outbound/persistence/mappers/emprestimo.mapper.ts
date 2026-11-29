import { Emprestimo as EmprestimoRegistro } from '../../../../../../generated/prisma/client.js';
import { Emprestimo } from '../../../../domain/entities/emprestimo.entity.js';
import { StatusEmprestimo } from '../../../../domain/enums/status-emprestimo.enum.js';

export type EmprestimoPersistencia = Pick<
  EmprestimoRegistro,
  | 'id'
  | 'leitorId'
  | 'exemplarId'
  | 'dataEmprestimo'
  | 'dataPrevistaDevolucao'
  | 'dataDevolucao'
  | 'status'
>;

export class EmprestimoMapper {
  static paraDominio(registro: EmprestimoPersistencia): Emprestimo {
    return new Emprestimo({
      id: registro.id,
      leitorId: registro.leitorId,
      exemplarId: registro.exemplarId,
      dataEmprestimo: registro.dataEmprestimo,
      dataPrevistaDevolucao: registro.dataPrevistaDevolucao,
      dataDevolucao: registro.dataDevolucao,
      status: StatusEmprestimo[registro.status],
    });
  }

  static paraPersistencia(emprestimo: Emprestimo): EmprestimoPersistencia {
    return {
      id: emprestimo.id,
      leitorId: emprestimo.leitorId,
      exemplarId: emprestimo.exemplarId,
      dataEmprestimo: emprestimo.dataEmprestimo,
      dataPrevistaDevolucao: emprestimo.dataPrevistaDevolucao,
      dataDevolucao: emprestimo.dataDevolucao,
      status: emprestimo.status,
    };
  }
}
