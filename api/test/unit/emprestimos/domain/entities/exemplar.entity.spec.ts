import { describe, expect, it } from 'vitest';

import { StatusExemplar } from '../../../../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';

import {
  ExemplarIndisponivelError,
  ReservaPrioritariaError,
} from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

import { Exemplar } from '../../../../../src/modules/emprestimos/domain/entities/exemplar.entity.js';

describe('Exemplar', () => {
  function criarExemplar(
    status: StatusExemplar = StatusExemplar.DISPONIVEL,
  ): Exemplar {
    return new Exemplar({
      id: 'exemplar-1',
      obraId: 'obra-1',
      status,
    });
  }

  describe('identificação', () => {
    it('deve representar os dados do exemplar', () => {
      const exemplar = criarExemplar();

      expect(exemplar.id).toBe('exemplar-1');
      expect(exemplar.obraId).toBe('obra-1');
      expect(exemplar.status).toBe(StatusExemplar.DISPONIVEL);
    });
  });

  describe('disponibilidade', () => {
    it('deve identificar um exemplar disponível', () => {
      const exemplar = criarExemplar();

      expect(exemplar.estaDisponivel()).toBe(true);
      expect(exemplar.estaReservado()).toBe(false);
    });

    it('deve identificar um exemplar reservado', () => {
      const exemplar = criarExemplar(StatusExemplar.RESERVADO);

      expect(exemplar.estaReservado()).toBe(true);
      expect(exemplar.estaDisponivel()).toBe(false);
    });
  });

  describe('emprestar', () => {
    it('deve emprestar um exemplar disponível', () => {
      const exemplar = criarExemplar();

      exemplar.emprestar('leitor-1');

      expect(exemplar.status).toBe(StatusExemplar.EMPRESTADO);
    });

    it('deve emprestar um exemplar reservado ao leitor prioritário', () => {
      const exemplar = criarExemplar(StatusExemplar.RESERVADO);

      exemplar.emprestar('leitor-1', 'leitor-1');

      expect(exemplar.status).toBe(StatusExemplar.EMPRESTADO);
    });

    it('não deve emprestar um exemplar reservado para outro leitor', () => {
      const exemplar = criarExemplar(StatusExemplar.RESERVADO);

      expect(() => exemplar.emprestar('leitor-1', 'leitor-2')).toThrow(
        ReservaPrioritariaError,
      );

      expect(exemplar.status).toBe(StatusExemplar.RESERVADO);
    });

    it('não deve ignorar uma reserva prioritária mesmo com exemplar disponível', () => {
      const exemplar = criarExemplar();

      expect(() => exemplar.emprestar('leitor-1', 'leitor-2')).toThrow(
        ReservaPrioritariaError,
      );

      expect(exemplar.status).toBe(StatusExemplar.DISPONIVEL);
    });

    it('não deve emprestar um exemplar reservado sem identificar o leitor prioritário', () => {
      const exemplar = criarExemplar(StatusExemplar.RESERVADO);

      expect(() => exemplar.emprestar('leitor-1')).toThrow(
        ExemplarIndisponivelError,
      );
    });

    it.each([StatusExemplar.EMPRESTADO, StatusExemplar.INDISPONIVEL])(
      'não deve emprestar um exemplar com status %s',
      (status) => {
        const exemplar = criarExemplar(status);

        expect(() => exemplar.emprestar('leitor-1')).toThrow(
          ExemplarIndisponivelError,
        );

        expect(exemplar.status).toBe(status);
      },
    );
  });

  describe('disponibilizar', () => {
    it('deve disponibilizar um exemplar emprestado', () => {
      const exemplar = criarExemplar(StatusExemplar.EMPRESTADO);

      exemplar.disponibilizar();

      expect(exemplar.status).toBe(StatusExemplar.DISPONIVEL);
    });

    it.each([
      StatusExemplar.DISPONIVEL,
      StatusExemplar.RESERVADO,
      StatusExemplar.INDISPONIVEL,
    ])(
      'não deve disponibilizar pela devolução um exemplar com status %s',
      (status) => {
        const exemplar = criarExemplar(status);

        expect(() => exemplar.disponibilizar()).toThrow(
          ExemplarIndisponivelError,
        );

        expect(exemplar.status).toBe(status);
      },
    );
  });

  describe('reservar', () => {
    it('deve reservar um exemplar emprestado após sua devolução', () => {
      const exemplar = criarExemplar(StatusExemplar.EMPRESTADO);

      exemplar.reservar();

      expect(exemplar.status).toBe(StatusExemplar.RESERVADO);
    });

    it.each([
      StatusExemplar.DISPONIVEL,
      StatusExemplar.RESERVADO,
      StatusExemplar.INDISPONIVEL,
    ])(
      'não deve reservar pela devolução um exemplar com status %s',
      (status) => {
        const exemplar = criarExemplar(status);

        expect(() => exemplar.reservar()).toThrow(ExemplarIndisponivelError);

        expect(exemplar.status).toBe(status);
      },
    );
  });
});
