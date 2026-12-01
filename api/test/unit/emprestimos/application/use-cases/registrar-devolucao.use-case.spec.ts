import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Emprestimo } from '../../../../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';
import { Exemplar } from '../../../../../src/modules/emprestimos/domain/entities/exemplar.entity.js';
import { Reserva } from '../../../../../src/modules/emprestimos/domain/entities/reserva.entity.js';
import { StatusEmprestimo } from '../../../../../src/modules/emprestimos/domain/enums/status-emprestimo.enum.js';
import { StatusExemplar } from '../../../../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';
import { StatusReserva } from '../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';
import { EmprestimoJaDevolvidoError } from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';
import { FilaReservas } from '../../../../../src/modules/emprestimos/domain/services/fila-reservas.service.js';
import type { UnitOfWork } from '../../../../../src/modules/emprestimos/application/ports/unit-of-work.port.js';
import { RegistrarDevolucaoUseCase } from '../../../../../src/modules/emprestimos/application/use-cases/registrar-devolucao.use-case.js';

const AGORA = new Date('2026-11-30T12:00:00.000Z');
const emprestimo = () =>
  Emprestimo.criar({
    id: 'emprestimo-1',
    leitorId: 'leitor-1',
    exemplarId: 'exemplar-1',
    dataEmprestimo: new Date('2026-11-25T12:00:00.000Z'),
    dataPrevistaDevolucao: new Date('2026-12-09T12:00:00.000Z'),
  });
const exemplar = () =>
  new Exemplar({
    id: 'exemplar-1',
    obraId: 'obra-1',
    status: StatusExemplar.EMPRESTADO,
  });
const reserva = (id: string, dia: string, status = StatusReserva.PENDENTE) =>
  new Reserva({
    id,
    obraId: 'obra-1',
    leitorId: `leitor-${id}`,
    dataSolicitacao: new Date(dia),
    prazoRetirada: null,
    status,
  });

describe('RegistrarDevolucaoUseCase', () => {
  const emprestimos = {
    buscarPorId: vi.fn(),
    buscarPorIdComBloqueio: vi.fn(),
    listarAtivosPorLeitor: vi.fn(),
    salvar: vi.fn(),
  };
  const exemplares = { buscarPorIdComBloqueio: vi.fn(), salvar: vi.fn() };
  const reservas = {
    listarAtivasPorObra: vi.fn(),
    listarAtivasPorObraComBloqueio: vi.fn(),
    salvar: vi.fn(),
  };
  const unitOfWork = {
    executar: vi.fn(<T>(trabalho: () => Promise<T>) => trabalho()),
  };
  let useCase: RegistrarDevolucaoUseCase;

  beforeEach(() => {
    vi.clearAllMocks();
    emprestimos.buscarPorIdComBloqueio.mockResolvedValue(emprestimo());
    exemplares.buscarPorIdComBloqueio.mockResolvedValue(exemplar());
    reservas.listarAtivasPorObraComBloqueio.mockResolvedValue([]);
    useCase = new RegistrarDevolucaoUseCase(
      emprestimos,
      exemplares,
      reservas,
      unitOfWork as unknown as UnitOfWork,
      { agora: () => new Date(AGORA) },
      new FilaReservas(),
    );
  });

  it('devolve e disponibiliza o exemplar sem reserva pendente', async () => {
    const saida = await useCase.executar('emprestimo-1');
    expect(saida).toMatchObject({
      status: StatusEmprestimo.DEVOLVIDO,
      dataDevolucao: AGORA,
      reservaId: null,
    });
    expect(unitOfWork.executar).toHaveBeenCalledTimes(1);
    expect(emprestimos.buscarPorIdComBloqueio).toHaveBeenCalledWith(
      'emprestimo-1',
    );
    expect(exemplares.salvar.mock.calls[0][0].status).toBe(
      StatusExemplar.DISPONIVEL,
    );
    expect(reservas.salvar).not.toHaveBeenCalled();
  });

  it('destina o exemplar à primeira reserva pendente da obra', async () => {
    const aguardando = reserva(
      'a',
      '2026-11-01',
      StatusReserva.AGUARDANDO_RETIRADA,
    );
    const antiga = reserva('b', '2026-11-02');
    const nova = reserva('c', '2026-11-03');
    reservas.listarAtivasPorObraComBloqueio.mockResolvedValue([
      nova,
      aguardando,
      antiga,
    ]);
    const saida = await useCase.executar('emprestimo-1');
    expect(saida.reservaId).toBe(antiga.id);
    expect(antiga.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);
    expect(nova.status).toBe(StatusReserva.PENDENTE);
    expect(reservas.salvar).toHaveBeenCalledWith(antiga);
    expect(exemplares.salvar.mock.calls[0][0].status).toBe(
      StatusExemplar.RESERVADO,
    );
  });

  it('rejeita devolução duplicada sem persistir alterações', async () => {
    const devolvido = emprestimo();
    devolvido.devolver(AGORA);
    emprestimos.buscarPorIdComBloqueio.mockResolvedValue(devolvido);
    await expect(useCase.executar(devolvido.id)).rejects.toThrow(
      EmprestimoJaDevolvidoError,
    );
    expect(exemplares.buscarPorIdComBloqueio).not.toHaveBeenCalled();
    expect(emprestimos.salvar).not.toHaveBeenCalled();
  });
});
