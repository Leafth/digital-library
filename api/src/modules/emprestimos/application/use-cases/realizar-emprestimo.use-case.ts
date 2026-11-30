import { randomUUID } from 'node:crypto';

import { Emprestimo } from '../../domain/entities/emprestimo.entity.js';
import { StatusEmprestimo } from '../../domain/enums/status-emprestimo.enum.js';
import {
  ExemplarNaoEncontradoError,
  LeitorNaoEncontradoError,
} from '../../domain/errors/emprestimos.errors.js';
import { FilaReservas } from '../../domain/services/fila-reservas.service.js';
import { PoliticaEmprestimo } from '../../domain/services/politica-emprestimo.service.js';
import { Relogio } from '../ports/relogio.port.js';
import { EmprestimoRepository } from '../ports/repositories/emprestimo.repository.js';
import { ExemplarRepository } from '../ports/repositories/exemplar.repository.js';
import { LeitorRepository } from '../ports/repositories/leitor.repository.js';
import { ReservaRepository } from '../ports/repositories/reserva.repository.js';
import { UnitOfWork } from '../ports/unit-of-work.port.js';

export interface RealizarEmprestimoInput {
  leitorId: string;
  exemplarId: string;
}

export interface RealizarEmprestimoOutput {
  emprestimoId: string;
  leitorId: string;
  exemplarId: string;
  dataEmprestimo: Date;
  dataPrevistaDevolucao: Date;
  status: StatusEmprestimo;
}

export class RealizarEmprestimoUseCase {
  constructor(
    private readonly leitores: LeitorRepository,
    private readonly exemplares: ExemplarRepository,
    private readonly emprestimos: EmprestimoRepository,
    private readonly reservas: ReservaRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly relogio: Relogio,
    private readonly politica: PoliticaEmprestimo,
    private readonly filaReservas: FilaReservas,
  ) {}

  executar(
    entrada: RealizarEmprestimoInput,
  ): Promise<RealizarEmprestimoOutput> {
    return this.unitOfWork.executar(async () => {
      const agora = this.relogio.agora();

      const leitor = await this.leitores.buscarPorId(entrada.leitorId);

      if (!leitor) {
        throw new LeitorNaoEncontradoError();
      }

      const ativos = await this.emprestimos.listarAtivosPorLeitor(leitor.id);

      this.politica.validarElegibilidade(leitor, ativos, agora);

      const exemplar = await this.exemplares.buscarPorIdComBloqueio(
        entrada.exemplarId,
      );

      if (!exemplar) {
        throw new ExemplarNaoEncontradoError();
      }

      const reservasDaObra = await this.reservas.listarAtivasPorObra(
        exemplar.obraId,
      );

      // Exemplar RESERVADO: só o primeiro da fila da obra pode retirá-lo.
      // Exemplar DISPONIVEL: só reservas PENDENTES concorrem por ele; quem
      // está AGUARDANDO_RETIRADA já tem outro exemplar separado.
      const reservaPrioritaria = exemplar.estaReservado()
        ? this.filaReservas.buscarPrioritaria(exemplar.obraId, reservasDaObra)
        : this.filaReservas.buscarProximaPendente(
            exemplar.obraId,
            reservasDaObra,
          );

      exemplar.emprestar(leitor.id, reservaPrioritaria?.leitorId);

      reservaPrioritaria?.atender();

      const emprestimo = Emprestimo.criar({
        id: randomUUID(),
        leitorId: leitor.id,
        exemplarId: exemplar.id,
        dataEmprestimo: agora,
        dataPrevistaDevolucao:
          this.politica.calcularDataPrevistaDevolucao(agora),
      });

      await this.emprestimos.salvar(emprestimo);
      await this.exemplares.salvar(exemplar);

      if (reservaPrioritaria) {
        await this.reservas.salvar(reservaPrioritaria);
      }

      return {
        emprestimoId: emprestimo.id,
        leitorId: emprestimo.leitorId,
        exemplarId: emprestimo.exemplarId,
        dataEmprestimo: emprestimo.dataEmprestimo,
        dataPrevistaDevolucao: emprestimo.dataPrevistaDevolucao,
        status: emprestimo.status,
      };
    });
  }
}
