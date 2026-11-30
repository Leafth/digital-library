import type { RealizarEmprestimoOutput } from '../../../../application/use-cases/realizar-emprestimo.use-case.js';

export class EmprestimoResponseDto {
  id!: string;
  leitorId!: string;
  exemplarId!: string;
  dataEmprestimo!: string;
  dataPrevistaDevolucao!: string;
  status!: string;

  static deSaida(saida: RealizarEmprestimoOutput): EmprestimoResponseDto {
    return {
      id: saida.emprestimoId,
      leitorId: saida.leitorId,
      exemplarId: saida.exemplarId,
      dataEmprestimo: saida.dataEmprestimo.toISOString(),
      dataPrevistaDevolucao: saida.dataPrevistaDevolucao.toISOString(),
      status: saida.status,
    };
  }
}
