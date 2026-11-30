import { StatusEmprestimo } from '../../domain/enums/status-emprestimo.enum.js';
import {
  EmprestimoNaoEncontradoError,
  ExemplarNaoEncontradoError,
} from '../../domain/errors/emprestimos.errors.js';
import { FilaReservas } from '../../domain/services/fila-reservas.service.js';
import { Relogio } from '../ports/relogio.port.js';
import { EmprestimoRepository } from '../ports/repositories/emprestimo.repository.js';
import { ExemplarRepository } from '../ports/repositories/exemplar.repository.js';
import { ReservaRepository } from '../ports/repositories/reserva.repository.js';
import { UnitOfWork } from '../ports/unit-of-work.port.js';

export interface RegistrarDevolucaoOutput {
  emprestimoId: string;
  leitorId: string;
  exemplarId: string;
  dataDevolucao: Date;
  status: StatusEmprestimo;
  reservaId: string | null;
}

export class RegistrarDevolucaoUseCase {
  constructor(
    private readonly emprestimos: EmprestimoRepository,
    private readonly exemplares: ExemplarRepository,
    private readonly reservas: ReservaRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly relogio: Relogio,
    private readonly filaReservas: FilaReservas,
  ) {}

  executar(emprestimoId: string): Promise<RegistrarDevolucaoOutput> {
    return this.unitOfWork.executar(async () => {
      const emprestimo =
        await this.emprestimos.buscarPorIdComBloqueio(emprestimoId);
      if (!emprestimo) {
        throw new EmprestimoNaoEncontradoError();
      }

      emprestimo.devolver(this.relogio.agora());

      const exemplar = await this.exemplares.buscarPorIdComBloqueio(
        emprestimo.exemplarId,
      );
      if (!exemplar) {
        throw new ExemplarNaoEncontradoError();
      }

      const reservasDaObra = await this.reservas.listarAtivasPorObraComBloqueio(
        exemplar.obraId,
      );
      const proximaReserva = this.filaReservas.buscarProximaPendente(
        exemplar.obraId,
        reservasDaObra,
      );

      if (proximaReserva) {
        proximaReserva.aguardarRetirada();
        exemplar.reservar();
      } else {
        exemplar.disponibilizar();
      }

      await this.emprestimos.salvar(emprestimo);
      await this.exemplares.salvar(exemplar);
      if (proximaReserva) {
        await this.reservas.salvar(proximaReserva);
      }

      return {
        emprestimoId: emprestimo.id,
        leitorId: emprestimo.leitorId,
        exemplarId: exemplar.id,
        dataDevolucao: emprestimo.dataDevolucao!,
        status: emprestimo.status,
        reservaId: proximaReserva?.id ?? null,
      };
    });
  }
}
