import { describe, expect, it } from 'vitest';

import { DomainError } from './domain.error.js';

import {
  LeitorInativoError,
  LimiteEmprestimosAtingidoError,
  EmprestimoEmAtrasoError,
  ExemplarIndisponivelError,
  ReservaPrioritariaError,
  EmprestimoNaoEncontradoError,
  EmprestimoJaDevolvidoError,
  ExemplarNaoEncontradoError,
  DataEmprestimoInvalidaError,
  PrazoDevolucaoInvalidoError,
  DataDevolucaoInvalidaError,
  EstadoEmprestimoInvalidoError,
  ReservaTransicaoInvalidaError,
} from './emprestimos.errors.js';

describe('Erros de domínio de empréstimos', () => {
  const erros = [
    LeitorInativoError,
    LimiteEmprestimosAtingidoError,
    EmprestimoEmAtrasoError,
    ExemplarIndisponivelError,
    ReservaPrioritariaError,
    EmprestimoNaoEncontradoError,
    EmprestimoJaDevolvidoError,
    ExemplarNaoEncontradoError,
    DataEmprestimoInvalidaError,
    PrazoDevolucaoInvalidoError,
    DataDevolucaoInvalidaError,
    EstadoEmprestimoInvalidoError,
    ReservaTransicaoInvalidaError,
  ];

  it.each(erros)('%s deve representar um erro de domínio', (ClasseErro) => {
    const erro = new ClasseErro();

    expect(erro).toBeInstanceOf(Error);
    expect(erro).toBeInstanceOf(DomainError);
    expect(erro).toBeInstanceOf(ClasseErro);
    expect(erro.name).toBe(ClasseErro.name);
    expect(erro.message).not.toBe('');
  });
});
