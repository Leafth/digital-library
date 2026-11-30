import { StatusEmprestimo } from '../../../../../../../src/modules/emprestimos/domain/enums/status-emprestimo.enum.js';
import { StatusExemplar } from '../../../../../../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';
import { StatusReserva } from '../../../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';
import { SituacaoLeitor } from '../../../../../../../src/modules/emprestimos/domain/enums/situacao-leitor.enum.js';
import { EmprestimoMapper } from '../../../../../../../src/modules/emprestimos/adapters/outbound/persistence/mappers/emprestimo.mapper.js';
import { ExemplarMapper } from '../../../../../../../src/modules/emprestimos/adapters/outbound/persistence/mappers/exemplar.mapper.js';
import { LeitorMapper } from '../../../../../../../src/modules/emprestimos/adapters/outbound/persistence/mappers/leitor.mapper.js';
import { ReservaMapper } from '../../../../../../../src/modules/emprestimos/adapters/outbound/persistence/mappers/reserva.mapper.js';

describe('Mapeadores de persistência', () => {
  it('converte empréstimo do banco para o domínio e de volta', () => {
    const registro = {
      id: 'emprestimo-1',
      leitorId: 'leitor-1',
      exemplarId: 'exemplar-1',
      dataEmprestimo: new Date('2026-11-01T10:00:00Z'),
      dataPrevistaDevolucao: new Date('2026-11-15T10:00:00Z'),
      dataDevolucao: new Date('2026-11-10T10:00:00Z'),
      status: 'DEVOLVIDO' as const,
    };

    const emprestimo = EmprestimoMapper.paraDominio(registro);

    expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);
    expect(emprestimo.estaAtivo()).toBe(false);
    expect(EmprestimoMapper.paraPersistencia(emprestimo)).toEqual(registro);
  });

  it('converte exemplar do banco para o domínio e de volta', () => {
    const registro = {
      id: 'exemplar-1',
      obraId: 'obra-1',
      status: 'RESERVADO' as const,
    };

    const exemplar = ExemplarMapper.paraDominio(registro);

    expect(exemplar.estaReservado()).toBe(true);
    expect(exemplar.status).toBe(StatusExemplar.RESERVADO);
    expect(ExemplarMapper.paraPersistencia(exemplar)).toEqual(registro);
  });

  it('converte reserva do banco para o domínio e de volta', () => {
    const registro = {
      id: 'reserva-1',
      obraId: 'obra-1',
      leitorId: 'leitor-1',
      dataSolicitacao: new Date('2026-11-01T10:00:00Z'),
      prazoRetirada: null,
      status: 'PENDENTE' as const,
    };

    const reserva = ReservaMapper.paraDominio(registro);

    expect(reserva.estaPendente()).toBe(true);
    expect(reserva.status).toBe(StatusReserva.PENDENTE);
    expect(ReservaMapper.paraPersistencia(reserva)).toEqual(registro);
  });

  it('monta o leitor com nome e e-mail do usuário', () => {
    const leitor = LeitorMapper.paraDominio({
      id: 'leitor-1',
      situacao: 'SUSPENSO',
      usuario: { nome: 'Ana', email: 'ana@example.com' },
    });

    expect(leitor.nome).toBe('Ana');
    expect(leitor.email).toBe('ana@example.com');
    expect(leitor.situacao).toBe(SituacaoLeitor.SUSPENSO);
    expect(leitor.estaAtivo()).toBe(false);
  });
});
