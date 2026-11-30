import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RealizarEmprestimoUseCase } from '../../../../../src/modules/emprestimos/application/use-cases/realizar-emprestimo.use-case.js';
import type { UnitOfWork } from '../../../../../src/modules/emprestimos/application/ports/unit-of-work.port.js';
import { Emprestimo } from '../../../../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';
import { Exemplar } from '../../../../../src/modules/emprestimos/domain/entities/exemplar.entity.js';
import { Leitor } from '../../../../../src/modules/emprestimos/domain/entities/leitor.entity.js';
import { Reserva } from '../../../../../src/modules/emprestimos/domain/entities/reserva.entity.js';
import { SituacaoLeitor } from '../../../../../src/modules/emprestimos/domain/enums/situacao-leitor.enum.js';
import { StatusExemplar } from '../../../../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';
import { StatusReserva } from '../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';
import {
  EmprestimoEmAtrasoError,
  ExemplarIndisponivelError,
  LeitorNaoEncontradoError,
  LimiteEmprestimosAtingidoError,
  ReservaPrioritariaError,
} from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';
import { FilaReservas } from '../../../../../src/modules/emprestimos/domain/services/fila-reservas.service.js';
import { PoliticaEmprestimo } from '../../../../../src/modules/emprestimos/domain/services/politica-emprestimo.service.js';

const AGORA = new Date('2026-11-30T12:00:00.000Z');

const leitor = new Leitor({
  id: 'leitor-1',
  nome: 'Ana',
  email: 'ana@example.com',
  situacao: SituacaoLeitor.ATIVO,
});

function exemplar(status = StatusExemplar.DISPONIVEL): Exemplar {
  return new Exemplar({ id: 'exemplar-1', obraId: 'obra-1', status });
}

function reserva(
  leitorId: string,
  status = StatusReserva.AGUARDANDO_RETIRADA,
): Reserva {
  return new Reserva({
    id: `reserva-${leitorId}`,
    obraId: 'obra-1',
    leitorId,
    dataSolicitacao: new Date('2026-11-10T00:00:00Z'),
    prazoRetirada: null,
    status,
  });
}

function emprestimoAtivo(
  id: string,
  dataEmprestimo = new Date('2026-11-25T12:00:00Z'),
): Emprestimo {
  const dataPrevistaDevolucao = new Date(dataEmprestimo);
  dataPrevistaDevolucao.setUTCDate(dataPrevistaDevolucao.getUTCDate() + 14);

  return Emprestimo.criar({
    id,
    leitorId: leitor.id,
    exemplarId: `exemplar-${id}`,
    dataEmprestimo,
    dataPrevistaDevolucao,
  });
}

describe('RealizarEmprestimoUseCase', () => {
  const leitores = { buscarPorId: vi.fn() };
  const emprestimos = {
    buscarPorId: vi.fn(),
    buscarPorIdComBloqueio: vi.fn(),
    listarAtivosPorLeitor: vi.fn(),
    salvar: vi.fn(),
  };
  const exemplares = { buscarPorIdComBloqueio: vi.fn(), salvar: vi.fn() };
  const reservas = { listarAtivasPorObra: vi.fn(), listarAtivasPorObraComBloqueio: vi.fn(), salvar: vi.fn() };
  const unitOfWork = {
    executar: vi.fn(<T>(trabalho: () => Promise<T>) => trabalho()),
  };

  let useCase: RealizarEmprestimoUseCase;

  const executar = () =>
    useCase.executar({ leitorId: leitor.id, exemplarId: 'exemplar-1' });

  beforeEach(() => {
    vi.clearAllMocks();

    leitores.buscarPorId.mockResolvedValue(leitor);
    emprestimos.listarAtivosPorLeitor.mockResolvedValue([]);
    exemplares.buscarPorIdComBloqueio.mockResolvedValue(exemplar());
    reservas.listarAtivasPorObra.mockResolvedValue([]);

    useCase = new RealizarEmprestimoUseCase(
      leitores,
      exemplares,
      emprestimos,
      reservas,
      unitOfWork as unknown as UnitOfWork,
      { agora: () => new Date(AGORA) },
      new PoliticaEmprestimo(),
      new FilaReservas(),
    );
  });

  it('cria o empréstimo com prazo de 14 dias e empresta o exemplar', async () => {
    const saida = await executar();

    expect(saida.dataEmprestimo).toEqual(AGORA);
    expect(saida.dataPrevistaDevolucao).toEqual(
      new Date('2026-12-14T12:00:00.000Z'),
    );
    expect(unitOfWork.executar).toHaveBeenCalledTimes(1);
    expect(emprestimos.salvar).toHaveBeenCalledTimes(1);
    expect(exemplares.salvar.mock.calls[0][0].status).toBe(
      StatusExemplar.EMPRESTADO,
    );
  });

  it('atende a reserva quando o leitor é o primeiro da fila', async () => {
    const reservaDoLeitor = reserva(leitor.id);
    exemplares.buscarPorIdComBloqueio.mockResolvedValue(
      exemplar(StatusExemplar.RESERVADO),
    );
    reservas.listarAtivasPorObra.mockResolvedValue([reservaDoLeitor]);

    await executar();

    expect(reservaDoLeitor.status).toBe(StatusReserva.ATENDIDA);
    expect(reservas.salvar).toHaveBeenCalledWith(reservaDoLeitor);
  });

  it('empresta exemplar disponível mesmo com outro leitor aguardando retirada de outro exemplar', async () => {
    const reservaDeOutro = reserva(
      'leitor-2',
      StatusReserva.AGUARDANDO_RETIRADA,
    );
    reservas.listarAtivasPorObra.mockResolvedValue([reservaDeOutro]);

    await executar();

    expect(emprestimos.salvar).toHaveBeenCalledTimes(1);
    expect(reservaDeOutro.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);
    expect(reservas.salvar).not.toHaveBeenCalled();
  });

  it.each([
    [
      'leitor inexistente',
      LeitorNaoEncontradoError,
      () => {
        leitores.buscarPorId.mockResolvedValue(null);
      },
    ],
    [
      'limite de empréstimos atingido',
      LimiteEmprestimosAtingidoError,
      () => {
        emprestimos.listarAtivosPorLeitor.mockResolvedValue(
          ['e1', 'e2', 'e3'].map((id) => emprestimoAtivo(id)),
        );
      },
    ],
    [
      'leitor com empréstimo em atraso',
      EmprestimoEmAtrasoError,
      () => {
        // Prazo terminou em 2026-11-15, antes de AGORA.
        emprestimos.listarAtivosPorLeitor.mockResolvedValue([
          emprestimoAtivo('e1', new Date('2026-11-01T12:00:00Z')),
        ]);
      },
    ],
    [
      'exemplar indisponível',
      ExemplarIndisponivelError,
      () => {
        exemplares.buscarPorIdComBloqueio.mockResolvedValue(
          exemplar(StatusExemplar.EMPRESTADO),
        );
      },
    ],
    [
      'exemplar reservado para outro leitor',
      ReservaPrioritariaError,
      () => {
        exemplares.buscarPorIdComBloqueio.mockResolvedValue(
          exemplar(StatusExemplar.RESERVADO),
        );
        reservas.listarAtivasPorObra.mockResolvedValue([reserva('leitor-2')]);
      },
    ],
    [
      'exemplar disponível com reserva pendente de outro leitor',
      ReservaPrioritariaError,
      () => {
        reservas.listarAtivasPorObra.mockResolvedValue([
          reserva('leitor-2', StatusReserva.PENDENTE),
        ]);
      },
    ],
  ])('rejeita %s sem persistir nada', async (_, erro, preparar) => {
    preparar();

    await expect(executar()).rejects.toThrow(erro);

    expect(emprestimos.salvar).not.toHaveBeenCalled();
    expect(exemplares.salvar).not.toHaveBeenCalled();
    expect(reservas.salvar).not.toHaveBeenCalled();
  });
});
