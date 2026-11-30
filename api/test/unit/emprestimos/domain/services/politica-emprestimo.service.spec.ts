import { describe, expect, it } from 'vitest';

import { Emprestimo } from '../../../../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';
import { Leitor } from '../../../../../src/modules/emprestimos/domain/entities/leitor.entity.js';

import { SituacaoLeitor } from '../../../../../src/modules/emprestimos/domain/enums/situacao-leitor.enum.js';

import {
  LeitorInativoError,
  LimiteEmprestimosAtingidoError,
  EmprestimoEmAtrasoError,
} from '../../../../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

import { PoliticaEmprestimo } from '../../../../../src/modules/emprestimos/domain/services/politica-emprestimo.service.js';

describe('PoliticaEmprestimo', () => {
  const politica = new PoliticaEmprestimo();

  const dataReferencia = new Date('2026-11-29T10:00:00Z');

  function criarLeitor(
    situacao: SituacaoLeitor = SituacaoLeitor.ATIVO,
  ): Leitor {
    return new Leitor({
      id: 'leitor-1',
      nome: 'João Silva',
      email: 'joao@example.com',
      situacao,
    });
  }

  function criarEmprestimo(
    id: string,
    dataPrevista: Date = new Date('2026-12-05T10:00:00Z'),
  ): Emprestimo {
    return Emprestimo.criar({
      id,
      leitorId: 'leitor-1',
      exemplarId: `exemplar-${id}`,
      dataEmprestimo: new Date('2026-11-15T10:00:00Z'),
      dataPrevistaDevolucao: dataPrevista,
    });
  }

  describe('validarElegibilidade', () => {
    it('deve permitir um leitor ativo sem empréstimos', () => {
      const leitor = criarLeitor();

      expect(() =>
        politica.validarElegibilidade(leitor, [], dataReferencia),
      ).not.toThrow();
    });

    it.each([SituacaoLeitor.SUSPENSO, SituacaoLeitor.INATIVO])(
      'não deve permitir empréstimos para um leitor %s',
      (situacao) => {
        const leitor = criarLeitor(situacao);

        expect(() =>
          politica.validarElegibilidade(leitor, [], dataReferencia),
        ).toThrow(LeitorInativoError);
      },
    );

    it('deve permitir um leitor com dois empréstimos ativos', () => {
      const leitor = criarLeitor();

      const emprestimos = [criarEmprestimo('1'), criarEmprestimo('2')];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).not.toThrow();
    });

    it('não deve permitir um leitor com três empréstimos ativos', () => {
      const leitor = criarLeitor();

      const emprestimos = [
        criarEmprestimo('1'),
        criarEmprestimo('2'),
        criarEmprestimo('3'),
      ];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).toThrow(LimiteEmprestimosAtingidoError);
    });

    it('não deve permitir um leitor acima do limite de empréstimos', () => {
      const leitor = criarLeitor();

      const emprestimos = [
        criarEmprestimo('1'),
        criarEmprestimo('2'),
        criarEmprestimo('3'),
        criarEmprestimo('4'),
      ];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).toThrow(LimiteEmprestimosAtingidoError);
    });

    it('não deve contabilizar empréstimos devolvidos no limite', () => {
      const leitor = criarLeitor();

      const emprestimoDevolvido = criarEmprestimo('3');

      emprestimoDevolvido.devolver(new Date('2026-11-25T10:00:00Z'));

      const emprestimos = [
        criarEmprestimo('1'),
        criarEmprestimo('2'),
        emprestimoDevolvido,
      ];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).not.toThrow();
    });

    it('não deve permitir um leitor com empréstimo em atraso', () => {
      const leitor = criarLeitor();

      const emprestimoAtrasado = criarEmprestimo(
        '1',
        new Date('2026-11-28T10:00:00Z'),
      );

      expect(() =>
        politica.validarElegibilidade(
          leitor,
          [emprestimoAtrasado],
          dataReferencia,
        ),
      ).toThrow(EmprestimoEmAtrasoError);
    });

    it('deve identificar atrasos entre vários empréstimos ativos', () => {
      const leitor = criarLeitor();

      const emprestimos = [
        criarEmprestimo('1'),
        criarEmprestimo('2', new Date('2026-11-28T10:00:00Z')),
      ];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).toThrow(EmprestimoEmAtrasoError);
    });

    it('deve permitir empréstimos no instante do vencimento', () => {
      const leitor = criarLeitor();

      const emprestimo = criarEmprestimo('1', dataReferencia);

      expect(() =>
        politica.validarElegibilidade(leitor, [emprestimo], dataReferencia),
      ).not.toThrow();
    });

    it('não deve considerar atrasado um empréstimo já devolvido', () => {
      const leitor = criarLeitor();

      const emprestimo = criarEmprestimo('1', new Date('2026-11-20T10:00:00Z'));

      emprestimo.devolver(new Date('2026-11-25T10:00:00Z'));

      expect(() =>
        politica.validarElegibilidade(leitor, [emprestimo], dataReferencia),
      ).not.toThrow();
    });

    it('não deve contabilizar empréstimos ativos de outros leitores', () => {
      const leitor = criarLeitor();

      const emprestimos = [
        criarEmprestimo('1'),
        criarEmprestimo('2'),
        Emprestimo.criar({
          id: 'emprestimo-3',
          leitorId: 'outro-leitor',
          exemplarId: 'exemplar-3',
          dataEmprestimo: new Date('2026-11-20T10:00:00Z'),
          dataPrevistaDevolucao: new Date('2026-12-04T10:00:00Z'),
        }),
      ];

      expect(() =>
        politica.validarElegibilidade(leitor, emprestimos, dataReferencia),
      ).not.toThrow();
    });

    it('não deve considerar atrasos de outros leitores', () => {
      const leitor = criarLeitor();

      const emprestimo = Emprestimo.criar({
        id: 'emprestimo-3',
        leitorId: 'outro-leitor',
        exemplarId: 'exemplar-3',
        dataEmprestimo: new Date('2026-11-01T10:00:00Z'),
        dataPrevistaDevolucao: new Date('2026-11-15T10:00:00Z'),
      });

      expect(() =>
        politica.validarElegibilidade(leitor, [emprestimo], dataReferencia),
      ).not.toThrow();
    });
  });

  describe('calcularDataPrevistaDevolucao', () => {
    it('deve calcular o prazo de 14 dias corridos', () => {
      const dataEmprestimo = new Date('2026-11-01T10:00:00Z');

      const resultado = politica.calcularDataPrevistaDevolucao(dataEmprestimo);

      expect(resultado).toEqual(new Date('2026-11-15T10:00:00Z'));
    });

    it('deve calcular corretamente a mudança de mês', () => {
      const resultado = politica.calcularDataPrevistaDevolucao(
        new Date('2026-11-29T10:00:00Z'),
      );

      expect(resultado).toEqual(new Date('2026-12-13T10:00:00Z'));
    });

    it('deve calcular corretamente a mudança de ano', () => {
      const resultado = politica.calcularDataPrevistaDevolucao(
        new Date('2026-12-25T10:00:00Z'),
      );

      expect(resultado).toEqual(new Date('2027-01-08T10:00:00Z'));
    });

    it('deve considerar corretamente anos bissextos', () => {
      const resultado = politica.calcularDataPrevistaDevolucao(
        new Date('2028-02-20T10:00:00Z'),
      );

      expect(resultado).toEqual(new Date('2028-03-05T10:00:00Z'));
    });

    it('não deve modificar a data original do empréstimo', () => {
      const dataEmprestimo = new Date('2026-11-29T10:00:00Z');

      politica.calcularDataPrevistaDevolucao(dataEmprestimo);

      expect(dataEmprestimo).toEqual(new Date('2026-11-29T10:00:00Z'));
    });
  });
});
