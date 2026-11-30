import { describe, expect, it } from 'vitest';

import { StatusReserva } from '../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';
import { ReservaTransicaoInvalidaError } from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';
import { Reserva } from '../../../../../src/modules/emprestimos/domain/entities/reserva.entity.js';

describe('Reserva', () => {
  function criarReserva(
    status: StatusReserva = StatusReserva.PENDENTE,
  ): Reserva {
    return new Reserva({
      id: 'reserva-1',
      obraId: 'obra-1',
      leitorId: 'leitor-1',
      dataSolicitacao: new Date('2026-11-29T10:00:00Z'),
      prazoRetirada: null,
      status,
    });
  }

  describe('identificação', () => {
    it('deve representar os dados da reserva', () => {
      const reserva = criarReserva();

      expect(reserva.id).toBe('reserva-1');
      expect(reserva.obraId).toBe('obra-1');
      expect(reserva.leitorId).toBe('leitor-1');
      expect(reserva.dataSolicitacao).toEqual(new Date('2026-11-29T10:00:00Z'));
      expect(reserva.prazoRetirada).toBeNull();
      expect(reserva.status).toBe(StatusReserva.PENDENTE);
    });
  });

  describe('pertenceA', () => {
    it('deve identificar o leitor proprietário da reserva', () => {
      const reserva = criarReserva();

      expect(reserva.pertenceA('leitor-1')).toBe(true);
    });

    it('não deve identificar outro leitor como proprietário', () => {
      const reserva = criarReserva();

      expect(reserva.pertenceA('leitor-2')).toBe(false);
    });
  });

  describe('atender', () => {
    it('deve atender uma reserva pendente', () => {
      const reserva = criarReserva();

      reserva.atender();

      expect(reserva.status).toBe(StatusReserva.ATENDIDA);
    });

    it('deve atender uma reserva aguardando retirada', () => {
      const reserva = criarReserva(StatusReserva.AGUARDANDO_RETIRADA);

      reserva.atender();

      expect(reserva.status).toBe(StatusReserva.ATENDIDA);
    });

    it.each([
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])('não deve atender uma reserva com status %s', (status) => {
      const reserva = criarReserva(status);

      expect(() => reserva.atender()).toThrow(ReservaTransicaoInvalidaError);

      expect(reserva.status).toBe(status);
    });
  });

  describe('aguardarRetirada', () => {
    it('deve disponibilizar uma reserva pendente para retirada', () => {
      const reserva = criarReserva();
      const prazo = new Date('2026-12-01T10:00:00Z');

      reserva.aguardarRetirada(prazo);

      expect(reserva.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);
      expect(reserva.prazoRetirada).toEqual(prazo);
    });

    it('deve permitir aguardar retirada sem prazo definido', () => {
      const reserva = criarReserva();

      reserva.aguardarRetirada();

      expect(reserva.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);
      expect(reserva.prazoRetirada).toBeNull();
    });

    it.each([
      StatusReserva.AGUARDANDO_RETIRADA,
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])(
      'não deve disponibilizar para retirada uma reserva com status %s',
      (status) => {
        const reserva = criarReserva(status);

        expect(() => reserva.aguardarRetirada()).toThrow(
          ReservaTransicaoInvalidaError,
        );

        expect(reserva.status).toBe(status);
      },
    );
  });

  describe('encapsulamento', () => {
    it('deve preservar a data de solicitação recebida', () => {
      const data = new Date('2026-11-29T10:00:00Z');

      const reserva = new Reserva({
        id: 'reserva-1',
        obraId: 'obra-1',
        leitorId: 'leitor-1',
        dataSolicitacao: data,
        prazoRetirada: null,
        status: StatusReserva.PENDENTE,
      });

      data.setUTCFullYear(2030);

      expect(reserva.dataSolicitacao).toEqual(new Date('2026-11-29T10:00:00Z'));
    });

    it('não deve permitir modificar a data de solicitação pelo getter', () => {
      const reserva = criarReserva();

      reserva.dataSolicitacao.setUTCFullYear(2030);

      expect(reserva.dataSolicitacao).toEqual(new Date('2026-11-29T10:00:00Z'));
    });

    it('deve preservar o prazo recebido ao aguardar retirada', () => {
      const reserva = criarReserva();
      const prazo = new Date('2026-12-01T10:00:00Z');

      reserva.aguardarRetirada(prazo);

      prazo.setUTCFullYear(2030);

      expect(reserva.prazoRetirada).toEqual(new Date('2026-12-01T10:00:00Z'));
    });

    it('não deve permitir modificar o prazo de retirada pelo getter', () => {
      const reserva = criarReserva();

      reserva.aguardarRetirada(new Date('2026-12-01T10:00:00Z'));

      reserva.prazoRetirada?.setUTCFullYear(2030);

      expect(reserva.prazoRetirada).toEqual(new Date('2026-12-01T10:00:00Z'));
    });
  });

  describe('estaPendente', () => {
    it('deve identificar uma reserva pendente', () => {
      const reserva = criarReserva();

      expect(reserva.estaPendente()).toBe(true);
    });

    it.each([
      StatusReserva.AGUARDANDO_RETIRADA,
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])('não deve considerar pendente uma reserva %s', (status) => {
      const reserva = criarReserva(status);

      expect(reserva.estaPendente()).toBe(false);
    });
  });

  describe('estaAtiva', () => {
    it.each([StatusReserva.PENDENTE, StatusReserva.AGUARDANDO_RETIRADA])(
      'deve considerar ativa uma reserva %s',
      (status) => {
        const reserva = criarReserva(status);

        expect(reserva.estaAtiva()).toBe(true);
      },
    );

    it.each([
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])('não deve considerar ativa uma reserva %s', (status) => {
      const reserva = criarReserva(status);

      expect(reserva.estaAtiva()).toBe(false);
    });
  });
});
