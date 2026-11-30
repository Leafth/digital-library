import { describe, expect, it } from 'vitest';

import { Reserva } from '../../../../../src/modules/emprestimos/domain/entities/reserva.entity.js';
import { StatusReserva } from '../../../../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';

import { FilaReservas } from '../../../../../src/modules/emprestimos/domain/services/fila-reservas.service.js';

describe('FilaReservas', () => {
  const fila = new FilaReservas();

  function criarReserva(
    id: string,
    dataSolicitacao: string,
    status: StatusReserva = StatusReserva.PENDENTE,
    obraId = 'obra-1',
  ): Reserva {
    return new Reserva({
      id,
      obraId,
      leitorId: `leitor-${id}`,
      dataSolicitacao: new Date(dataSolicitacao),
      prazoRetirada: null,
      status,
    });
  }

  describe('buscarPrioritaria', () => {
    it('deve retornar null quando não existirem reservas', () => {
      expect(fila.buscarPrioritaria('obra-1', [])).toBeNull();
    });

    it('deve retornar a reserva mais antiga', () => {
      const primeira = criarReserva('1', '2026-11-25T10:00:00Z');

      const segunda = criarReserva('2', '2026-11-26T10:00:00Z');

      const terceira = criarReserva('3', '2026-11-27T10:00:00Z');

      expect(
        fila.buscarPrioritaria('obra-1', [terceira, segunda, primeira]),
      ).toBe(primeira);
    });

    it('deve considerar reservas aguardando retirada', () => {
      const primeira = criarReserva(
        '1',
        '2026-11-25T10:00:00Z',
        StatusReserva.AGUARDANDO_RETIRADA,
      );

      const segunda = criarReserva('2', '2026-11-26T10:00:00Z');

      expect(fila.buscarPrioritaria('obra-1', [segunda, primeira])).toBe(
        primeira,
      );
    });

    it.each([
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])('deve ignorar uma reserva %s', (status) => {
      const reservaInativa = criarReserva('1', '2026-11-25T10:00:00Z', status);

      const reservaPendente = criarReserva('2', '2026-11-26T10:00:00Z');

      expect(
        fila.buscarPrioritaria('obra-1', [reservaInativa, reservaPendente]),
      ).toBe(reservaPendente);
    });

    it('deve ignorar reservas de outras obras', () => {
      const outraObra = criarReserva(
        '1',
        '2026-11-25T10:00:00Z',
        StatusReserva.PENDENTE,
        'obra-2',
      );

      const reserva = criarReserva('2', '2026-11-26T10:00:00Z');

      expect(fila.buscarPrioritaria('obra-1', [outraObra, reserva])).toBe(
        reserva,
      );
    });

    it('deve retornar null quando todas as reservas estiverem inativas', () => {
      const reservas = [
        criarReserva('1', '2026-11-25T10:00:00Z', StatusReserva.ATENDIDA),
        criarReserva('2', '2026-11-26T10:00:00Z', StatusReserva.CANCELADA),
      ];

      expect(fila.buscarPrioritaria('obra-1', reservas)).toBeNull();
    });

    it('deve desempatar reservas com a mesma data pelo identificador', () => {
      const primeira = criarReserva('1', '2026-11-25T10:00:00Z');

      const segunda = criarReserva('2', '2026-11-25T10:00:00Z');

      expect(fila.buscarPrioritaria('obra-1', [segunda, primeira])).toBe(
        primeira,
      );
    });

    it('não deve modificar a ordem da lista original', () => {
      const primeira = criarReserva('1', '2026-11-25T10:00:00Z');

      const segunda = criarReserva('2', '2026-11-26T10:00:00Z');

      const reservas = [segunda, primeira];

      fila.buscarPrioritaria('obra-1', reservas);

      expect(reservas).toEqual([segunda, primeira]);
    });
  });

  describe('buscarProximaPendente', () => {
    it('deve retornar null quando a fila estiver vazia', () => {
      expect(fila.buscarProximaPendente('obra-1', [])).toBeNull();
    });

    it('deve retornar a reserva pendente mais antiga', () => {
      const primeira = criarReserva('1', '2026-11-25T10:00:00Z');

      const segunda = criarReserva('2', '2026-11-26T10:00:00Z');

      expect(fila.buscarProximaPendente('obra-1', [segunda, primeira])).toBe(
        primeira,
      );
    });

    it.each([
      StatusReserva.AGUARDANDO_RETIRADA,
      StatusReserva.ATENDIDA,
      StatusReserva.CANCELADA,
      StatusReserva.EXPIRADA,
    ])('deve ignorar uma reserva %s', (status) => {
      const reservaIgnorada = criarReserva('1', '2026-11-25T10:00:00Z', status);

      const reservaPendente = criarReserva('2', '2026-11-26T10:00:00Z');

      expect(
        fila.buscarProximaPendente('obra-1', [
          reservaIgnorada,
          reservaPendente,
        ]),
      ).toBe(reservaPendente);
    });

    it('deve ignorar reservas pendentes de outras obras', () => {
      const reserva = criarReserva(
        '1',
        '2026-11-25T10:00:00Z',
        StatusReserva.PENDENTE,
        'obra-2',
      );

      expect(fila.buscarProximaPendente('obra-1', [reserva])).toBeNull();
    });

    it('deve retornar null quando nenhuma reserva estiver pendente', () => {
      const reserva = criarReserva(
        '1',
        '2026-11-25T10:00:00Z',
        StatusReserva.AGUARDANDO_RETIRADA,
      );

      expect(fila.buscarProximaPendente('obra-1', [reserva])).toBeNull();
    });
  });
});
