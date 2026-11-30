import { describe, expect, it } from 'vitest';

import { Obra } from '../../../../../src/modules/emprestimos/domain/entities/obra.entity.js';

describe('Obra', () => {
  const dadosObra = {
    id: 'obra-1',
    titulo: 'Clean Code',
    autor: 'Robert C. Martin',
  };

  it('deve representar os dados bibliográficos da obra', () => {
    const obra = new Obra(dadosObra);

    expect(obra.id).toBe(dadosObra.id);
    expect(obra.titulo).toBe(dadosObra.titulo);
    expect(obra.autor).toBe(dadosObra.autor);
  });

  it('não deve permitir alterações por meio das propriedades originais', () => {
    const dados = { ...dadosObra };
    const obra = new Obra(dados);

    dados.titulo = 'Outro livro';

    expect(obra.titulo).toBe('Clean Code');
  });
});
