import { describe, expect, it } from 'vitest';

import { StatusEmprestimo } from '../../../../../src/modules/emprestimos/domain/enums/status-emprestimo.enum.js';
import {
  EmprestimoJaDevolvidoError,
  DataEmprestimoInvalidaError,
  PrazoDevolucaoInvalidoError,
  DataDevolucaoInvalidaError,
  EstadoEmprestimoInvalidoError,
} from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

import { Emprestimo } from '../../../../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';

describe('Emprestimo', () => {
  function criarEmprestimo(): Emprestimo {
    return Emprestimo.criar({
      id: 'emprestimo-1',
      leitorId: 'leitor-1',
      exemplarId: 'exemplar-1',
      dataEmprestimo: new Date('2026-11-29T10:00:00Z'),
      dataPrevistaDevolucao: new Date('2026-12-13T10:00:00Z'),
    });
  }

  describe('criação', () => {
    it('deve criar um empréstimo com os dados informados', () => {
      const emprestimo = criarEmprestimo();

      expect(emprestimo.id).toBe('emprestimo-1');
      expect(emprestimo.leitorId).toBe('leitor-1');
      expect(emprestimo.exemplarId).toBe('exemplar-1');

      expect(emprestimo.dataEmprestimo).toEqual(
        new Date('2026-11-29T10:00:00Z'),
      );

      expect(emprestimo.dataPrevistaDevolucao).toEqual(
        new Date('2026-12-13T10:00:00Z'),
      );
    });

    it('deve criar um empréstimo com status ativo', () => {
      const emprestimo = criarEmprestimo();

      expect(emprestimo.status).toBe(StatusEmprestimo.ATIVO);

      expect(emprestimo.estaAtivo()).toBe(true);
    });

    it('deve criar um empréstimo sem data de devolução', () => {
      const emprestimo = criarEmprestimo();

      expect(emprestimo.dataDevolucao).toBeNull();
    });

    it('deve permitir reconstituir um empréstimo devolvido', () => {
      const emprestimo = new Emprestimo({
        id: 'emprestimo-1',
        leitorId: 'leitor-1',
        exemplarId: 'exemplar-1',
        dataEmprestimo: new Date('2026-11-29T10:00:00Z'),
        dataPrevistaDevolucao: new Date('2026-12-13T10:00:00Z'),
        dataDevolucao: new Date('2026-12-10T10:00:00Z'),
        status: StatusEmprestimo.DEVOLVIDO,
      });

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(emprestimo.estaAtivo()).toBe(false);

      expect(emprestimo.dataDevolucao).toEqual(
        new Date('2026-12-10T10:00:00Z'),
      );
    });
  });

  describe('estaAtrasado', () => {
    it('não deve considerar atrasado antes do vencimento', () => {
      const emprestimo = criarEmprestimo();

      expect(emprestimo.estaAtrasado(new Date('2026-12-12T10:00:00Z'))).toBe(
        false,
      );
    });

    it('não deve considerar atrasado no instante do vencimento', () => {
      const emprestimo = criarEmprestimo();

      expect(emprestimo.estaAtrasado(new Date('2026-12-13T10:00:00Z'))).toBe(
        false,
      );
    });

    it('deve considerar atrasado após o vencimento', () => {
      const emprestimo = criarEmprestimo();

      expect(
        emprestimo.estaAtrasado(new Date('2026-12-13T10:00:00.001Z')),
      ).toBe(true);
    });

    it('não deve considerar atrasado um empréstimo devolvido', () => {
      const emprestimo = criarEmprestimo();

      emprestimo.devolver(new Date('2026-12-15T10:00:00Z'));

      expect(emprestimo.estaAtrasado(new Date('2026-12-20T10:00:00Z'))).toBe(
        false,
      );
    });
  });

  describe('devolver', () => {
    it('deve alterar o status para devolvido', () => {
      const emprestimo = criarEmprestimo();

      emprestimo.devolver(new Date('2026-12-10T10:00:00Z'));

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(emprestimo.estaAtivo()).toBe(false);
    });

    it('deve registrar a data efetiva da devolução', () => {
      const emprestimo = criarEmprestimo();
      const data = new Date('2026-12-10T10:00:00Z');

      emprestimo.devolver(data);

      expect(emprestimo.dataDevolucao).toEqual(data);
    });

    it('deve permitir a devolução de um empréstimo atrasado', () => {
      const emprestimo = criarEmprestimo();
      const data = new Date('2026-12-15T10:00:00Z');

      expect(emprestimo.estaAtrasado(data)).toBe(true);

      emprestimo.devolver(data);

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(emprestimo.dataDevolucao).toEqual(data);
    });

    it('não deve permitir uma devolução duplicada', () => {
      const emprestimo = criarEmprestimo();

      emprestimo.devolver(new Date('2026-12-10T10:00:00Z'));

      expect(() =>
        emprestimo.devolver(new Date('2026-12-11T10:00:00Z')),
      ).toThrow(EmprestimoJaDevolvidoError);
    });

    it('deve preservar a data original após uma devolução duplicada', () => {
      const emprestimo = criarEmprestimo();
      const dataOriginal = new Date('2026-12-10T10:00:00Z');

      emprestimo.devolver(dataOriginal);

      expect(() =>
        emprestimo.devolver(new Date('2026-12-11T10:00:00Z')),
      ).toThrow(EmprestimoJaDevolvidoError);

      expect(emprestimo.dataDevolucao).toEqual(dataOriginal);
    });
  });

  describe('encapsulamento', () => {
    it('deve preservar as datas recebidas na criação', () => {
      const dataEmprestimo = new Date('2026-11-29T10:00:00Z');

      const dataPrevistaDevolucao = new Date('2026-12-13T10:00:00Z');

      const emprestimo = Emprestimo.criar({
        id: 'emprestimo-1',
        leitorId: 'leitor-1',
        exemplarId: 'exemplar-1',
        dataEmprestimo,
        dataPrevistaDevolucao,
      });

      dataEmprestimo.setUTCFullYear(2030);
      dataPrevistaDevolucao.setUTCFullYear(2030);

      expect(emprestimo.dataEmprestimo).toEqual(
        new Date('2026-11-29T10:00:00Z'),
      );

      expect(emprestimo.dataPrevistaDevolucao).toEqual(
        new Date('2026-12-13T10:00:00Z'),
      );
    });

    it('não deve permitir alterações nas datas pelos getters', () => {
      const emprestimo = criarEmprestimo();

      emprestimo.dataEmprestimo.setUTCFullYear(2030);
      emprestimo.dataPrevistaDevolucao.setUTCFullYear(2030);

      expect(emprestimo.dataEmprestimo).toEqual(
        new Date('2026-11-29T10:00:00Z'),
      );

      expect(emprestimo.dataPrevistaDevolucao).toEqual(
        new Date('2026-12-13T10:00:00Z'),
      );
    });

    it('deve preservar a data recebida na devolução', () => {
      const emprestimo = criarEmprestimo();
      const data = new Date('2026-12-10T10:00:00Z');

      emprestimo.devolver(data);

      data.setUTCFullYear(2030);

      expect(emprestimo.dataDevolucao).toEqual(
        new Date('2026-12-10T10:00:00Z'),
      );
    });

    it('não deve permitir alterar a data de devolução pelo getter', () => {
      const emprestimo = criarEmprestimo();

      emprestimo.devolver(new Date('2026-12-10T10:00:00Z'));

      emprestimo.dataDevolucao?.setUTCFullYear(2030);

      expect(emprestimo.dataDevolucao).toEqual(
        new Date('2026-12-10T10:00:00Z'),
      );
    });
  });

  describe('invariantes de domínio', () => {
    function criarDadosValidos() {
      return {
        id: 'emprestimo-1',
        leitorId: 'leitor-1',
        exemplarId: 'exemplar-1',
        dataEmprestimo: new Date('2026-11-29T10:00:00Z'),
        dataPrevistaDevolucao: new Date('2026-12-13T10:00:00Z'),
      };
    }

    it('não deve criar um empréstimo com data inválida', () => {
      expect(() =>
        Emprestimo.criar({
          ...criarDadosValidos(),
          dataEmprestimo: new Date('invalid'),
        }),
      ).toThrow(DataEmprestimoInvalidaError);
    });

    it('não deve criar um empréstimo com prazo inválido', () => {
      expect(() =>
        Emprestimo.criar({
          ...criarDadosValidos(),
          dataPrevistaDevolucao: new Date('invalid'),
        }),
      ).toThrow(PrazoDevolucaoInvalidoError);
    });

    it('não deve criar um empréstimo com prazo anterior à realização', () => {
      expect(() =>
        Emprestimo.criar({
          ...criarDadosValidos(),
          dataPrevistaDevolucao: new Date('2026-11-28T10:00:00Z'),
        }),
      ).toThrow(PrazoDevolucaoInvalidoError);
    });

    it('não deve reconstituir um empréstimo ativo com data de devolução', () => {
      expect(
        () =>
          new Emprestimo({
            ...criarDadosValidos(),
            status: StatusEmprestimo.ATIVO,
            dataDevolucao: new Date('2026-12-05T10:00:00Z'),
          }),
      ).toThrow(EstadoEmprestimoInvalidoError);
    });

    it('não deve reconstituir um empréstimo devolvido sem data de devolução', () => {
      expect(
        () =>
          new Emprestimo({
            ...criarDadosValidos(),
            status: StatusEmprestimo.DEVOLVIDO,
            dataDevolucao: null,
          }),
      ).toThrow(EstadoEmprestimoInvalidoError);
    });

    it('não deve reconstituir um empréstimo com devolução anterior à realização', () => {
      expect(
        () =>
          new Emprestimo({
            ...criarDadosValidos(),
            status: StatusEmprestimo.DEVOLVIDO,
            dataDevolucao: new Date('2026-11-28T10:00:00Z'),
          }),
      ).toThrow(DataDevolucaoInvalidaError);
    });

    it('não deve reconstituir um empréstimo com data de devolução inválida', () => {
      expect(
        () =>
          new Emprestimo({
            ...criarDadosValidos(),
            status: StatusEmprestimo.DEVOLVIDO,
            dataDevolucao: new Date('invalid'),
          }),
      ).toThrow(DataDevolucaoInvalidaError);
    });

    it('não deve devolver um empréstimo com data inválida', () => {
      const emprestimo = Emprestimo.criar(criarDadosValidos());

      expect(() => emprestimo.devolver(new Date('invalid'))).toThrow(
        DataDevolucaoInvalidaError,
      );
    });

    it('não deve devolver um empréstimo antes da sua realização', () => {
      const emprestimo = Emprestimo.criar(criarDadosValidos());

      expect(() =>
        emprestimo.devolver(new Date('2026-11-28T10:00:00Z')),
      ).toThrow(DataDevolucaoInvalidaError);
    });

    it('deve preservar o estado após uma devolução inválida', () => {
      const emprestimo = Emprestimo.criar(criarDadosValidos());

      expect(() =>
        emprestimo.devolver(new Date('2026-11-28T10:00:00Z')),
      ).toThrow(DataDevolucaoInvalidaError);

      expect(emprestimo.status).toBe(StatusEmprestimo.ATIVO);

      expect(emprestimo.dataDevolucao).toBeNull();
    });

    it('deve permitir uma devolução no instante da realização do empréstimo', () => {
      const dados = criarDadosValidos();
      const emprestimo = Emprestimo.criar(dados);

      emprestimo.devolver(dados.dataEmprestimo);

      expect(emprestimo.status).toBe(StatusEmprestimo.DEVOLVIDO);

      expect(emprestimo.dataDevolucao).toEqual(dados.dataEmprestimo);
    });
  });
});
