import { Emprestimo } from '../entities/emprestimo.entity.js';
import { Leitor } from '../entities/leitor.entity.js';

import {
  LeitorInativoError,
  LimiteEmprestimosAtingidoError,
  EmprestimoEmAtrasoError,
} from '../errors/emprestimos.errors.js';

export class PoliticaEmprestimo {
  static readonly LIMITE_EMPRESTIMOS_ATIVOS = 3;
  static readonly PRAZO_DEVOLUCAO_DIAS = 14;

  validarElegibilidade(
    leitor: Leitor,
    emprestimos: readonly Emprestimo[],
    dataReferencia: Date,
  ): void {
    if (!leitor.estaAtivo()) {
      throw new LeitorInativoError();
    }

    const emprestimosAtivos = emprestimos.filter(
      (emprestimo) =>
        emprestimo.leitorId === leitor.id && emprestimo.estaAtivo(),
    );

    if (
      emprestimosAtivos.length >= PoliticaEmprestimo.LIMITE_EMPRESTIMOS_ATIVOS
    ) {
      throw new LimiteEmprestimosAtingidoError();
    }

    const possuiAtrasos = emprestimosAtivos.some((emprestimo) =>
      emprestimo.estaAtrasado(dataReferencia),
    );

    if (possuiAtrasos) {
      throw new EmprestimoEmAtrasoError();
    }
  }

  calcularDataPrevistaDevolucao(dataEmprestimo: Date): Date {
    const dataPrevista = new Date(dataEmprestimo);

    dataPrevista.setUTCDate(
      dataPrevista.getUTCDate() + PoliticaEmprestimo.PRAZO_DEVOLUCAO_DIAS,
    );

    return dataPrevista;
  }
}
