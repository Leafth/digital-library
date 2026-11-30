import { describe, expect, it } from 'vitest';

import { SituacaoLeitor } from '../../../../../src/modules/emprestimos/domain/enums/situacao-leitor.enum.js';
import { Leitor } from '../../../../../src/modules/emprestimos/domain/entities/leitor.entity.js';

describe('Leitor', () => {
  const dadosLeitor = {
    id: 'leitor-1',
    nome: 'João Silva',
    email: 'joao@example.com',
    situacao: SituacaoLeitor.ATIVO,
  };

  it('deve representar os dados do leitor', () => {
    const leitor = new Leitor(dadosLeitor);

    expect(leitor.id).toBe(dadosLeitor.id);
    expect(leitor.nome).toBe(dadosLeitor.nome);
    expect(leitor.email).toBe(dadosLeitor.email);
    expect(leitor.situacao).toBe(SituacaoLeitor.ATIVO);
  });

  it('deve identificar um leitor ativo', () => {
    const leitor = new Leitor(dadosLeitor);

    expect(leitor.estaAtivo()).toBe(true);
  });

  it('deve identificar um leitor suspenso como não ativo', () => {
    const leitor = new Leitor({
      ...dadosLeitor,
      situacao: SituacaoLeitor.SUSPENSO,
    });

    expect(leitor.estaAtivo()).toBe(false);
  });

  it('deve identificar um leitor inativo como não ativo', () => {
    const leitor = new Leitor({
      ...dadosLeitor,
      situacao: SituacaoLeitor.INATIVO,
    });

    expect(leitor.estaAtivo()).toBe(false);
  });

  it('não deve permitir alterações por meio das propriedades originais', () => {
    const dados = { ...dadosLeitor };
    const leitor = new Leitor(dados);

    dados.situacao = SituacaoLeitor.SUSPENSO;

    expect(leitor.estaAtivo()).toBe(true);
  });
});
