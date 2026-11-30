import { describe, expect, it } from 'vitest';

import { Emprestimo } from '../../../../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';
import { Exemplar } from '../../../../../src/modules/emprestimos/domain/entities/exemplar.entity.js';
import { Leitor } from '../../../../../src/modules/emprestimos/domain/entities/leitor.entity.js';
import { Reserva } from '../../../../../src/modules/emprestimos/domain/entities/reserva.entity.js';

import { SituacaoLeitor } from '../../../../../src/modules/emprestimos/domain/enums/situacao-leitor.enum.js';
import { StatusEmprestimo } from '../../../../../src/modules/emprestimos/domain/enums/status-emprestimo.enum.js';
import { StatusExemplar } from '../../../../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';
import { StatusReserva } from '../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';

import {
  ExemplarIndisponivelError,
  ReservaPrioritariaError,
} from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

import { FilaReservas } from '../../../../../src/modules/emprestimos/domain/services/fila-reservas.service.js';
import { PoliticaEmprestimo } from '../../../../../src/modules/emprestimos/domain/services/politica-emprestimo.service.js';

describe('Colaboração do domínio de empréstimos', () => {
  const politica = new PoliticaEmprestimo();
  const fila = new FilaReservas();

  const dataReferencia = new Date('2026-11-29T10:00:00Z');

  function criarLeitor(): Leitor {
    return new Leitor({
      id: 'leitor-1',
      nome: 'João Silva',
      email: 'joao@example.com',
      situacao: SituacaoLeitor.ATIVO,
    });
  }

  function criarExemplar(
    status: StatusExemplar = StatusExemplar.DISPONIVEL,
  ): Exemplar {
    return new Exemplar({
      id: 'exemplar-1',
      obraId: 'obra-1',
      status,
    });
  }

  function criarReserva(
    id: string,
    leitorId: string,
    dataSolicitacao: string,
    status: StatusReserva = StatusReserva.PENDENTE,
  ): Reserva {
    return new Reserva({
      id,
      obraId: 'obra-1',
      leitorId,
      dataSolicitacao: new Date(dataSolicitacao),
      prazoRetirada: null,
      status,
    });
  }

  function criarEmprestimo(): Emprestimo {
    return Emprestimo.criar({
      id: 'emprestimo-1',
      leitorId: 'leitor-1',
      exemplarId: 'exemplar-1',
      dataEmprestimo: dataReferencia,
      dataPrevistaDevolucao:
        politica.calcularDataPrevistaDevolucao(dataReferencia),
    });
  }

  describe('realização de empréstimo', () => {
    it('deve permitir empréstimo para leitor elegível sem reservas', () => {
      const leitor = criarLeitor();
      const exemplar = criarExemplar();

      politica.validarElegibilidade(leitor, [], dataReferencia);

      const prioritaria = fila.buscarPrioritaria(exemplar.obraId, []);

      expect(prioritaria).toBeNull();

      exemplar.emprestar(leitor.id, prioritaria?.leitorId);

      const emprestimo = criarEmprestimo();

      expect(exemplar.status).toBe(StatusExemplar.EMPRESTADO);

      expect(emprestimo.status).toBe(StatusEmprestimo.ATIVO);

      expect(emprestimo.dataPrevistaDevolucao).toEqual(
        new Date('2026-12-13T10:00:00Z'),
      );
    });

    it('deve atender a reserva do leitor prioritário', () => {
      const leitor = criarLeitor();

      const exemplar = criarExemplar(StatusExemplar.RESERVADO);

      const reserva = criarReserva(
        'reserva-1',
        leitor.id,
        '2026-11-25T10:00:00Z',
        StatusReserva.AGUARDANDO_RETIRADA,
      );

      politica.validarElegibilidade(leitor, [], dataReferencia);

      const prioritaria = fila.buscarPrioritaria(exemplar.obraId, [reserva]);

      exemplar.emprestar(leitor.id, prioritaria?.leitorId);

      prioritaria?.atender();

      expect(exemplar.status).toBe(StatusExemplar.EMPRESTADO);

      expect(reserva.status).toBe(StatusReserva.ATENDIDA);
    });

    it('não deve ignorar a reserva prioritária de outro leitor', () => {
      const leitor = criarLeitor();
      const exemplar = criarExemplar();

      const reserva = criarReserva(
        'reserva-1',
        'leitor-2',
        '2026-11-25T10:00:00Z',
      );

      const prioritaria = fila.buscarPrioritaria(exemplar.obraId, [reserva]);

      expect(() =>
        exemplar.emprestar(leitor.id, prioritaria?.leitorId),
      ).toThrow(ReservaPrioritariaError);

      expect(exemplar.status).toBe(StatusExemplar.DISPONIVEL);

      expect(reserva.status).toBe(StatusReserva.PENDENTE);
    });

    it('não deve emprestar exemplar indisponível mesmo ao leitor prioritário', () => {
      const leitor = criarLeitor();

      const exemplar = criarExemplar(StatusExemplar.INDISPONIVEL);

      const reserva = criarReserva(
        'reserva-1',
        leitor.id,
        '2026-11-25T10:00:00Z',
      );

      const prioritaria = fila.buscarPrioritaria(exemplar.obraId, [reserva]);

      expect(() =>
        exemplar.emprestar(leitor.id, prioritaria?.leitorId),
      ).toThrow(ExemplarIndisponivelError);

      expect(exemplar.status).toBe(StatusExemplar.INDISPONIVEL);
    });
  });

  describe('registro de devolução', () => {
    it('deve disponibilizar o exemplar quando não existem reservas pendentes', () => {
      const emprestimo = criarEmprestimo();

      const exemplar = criarExemplar(StatusExemplar.EMPRESTADO);

      emprestimo.devolver(new Date('2026-12-05T10:00:00Z'));

      const proxima = fila.buscarProximaPendente(exemplar.obraId, []);

      expect(proxima).toBeNull();

      exemplar.disponibilizar();

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(exemplar.status).toBe(StatusExemplar.DISPONIVEL);
    });

    it('deve reservar o exemplar para a primeira reserva pendente', () => {
      const emprestimo = criarEmprestimo();

      const exemplar = criarExemplar(StatusExemplar.EMPRESTADO);

      const primeira = criarReserva(
        'reserva-1',
        'leitor-2',
        '2026-11-25T10:00:00Z',
      );

      const segunda = criarReserva(
        'reserva-2',
        'leitor-3',
        '2026-11-26T10:00:00Z',
      );

      emprestimo.devolver(new Date('2026-12-05T10:00:00Z'));

      const proxima = fila.buscarProximaPendente(exemplar.obraId, [
        segunda,
        primeira,
      ]);

      expect(proxima).toBe(primeira);

      exemplar.reservar();
      proxima?.aguardarRetirada();

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(exemplar.status).toBe(StatusExemplar.RESERVADO);

      expect(primeira.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);

      expect(segunda.status).toBe(StatusReserva.PENDENTE);
    });

    it('não deve disponibilizar novamente uma reserva que já aguarda retirada', () => {
      const exemplar = criarExemplar(StatusExemplar.EMPRESTADO);

      const primeira = criarReserva(
        'reserva-1',
        'leitor-2',
        '2026-11-25T10:00:00Z',
        StatusReserva.AGUARDANDO_RETIRADA,
      );

      const segunda = criarReserva(
        'reserva-2',
        'leitor-3',
        '2026-11-26T10:00:00Z',
      );

      const proxima = fila.buscarProximaPendente(exemplar.obraId, [
        primeira,
        segunda,
      ]);

      expect(proxima).toBe(segunda);

      exemplar.reservar();
      proxima?.aguardarRetirada();

      expect(primeira.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);

      expect(segunda.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);

      expect(exemplar.status).toBe(StatusExemplar.RESERVADO);
    });
  });
});
