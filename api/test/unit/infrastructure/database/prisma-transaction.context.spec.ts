import { PrismaService } from '../../../../src/infrastructure/database/prisma.service.js';
import {
  PrismaTransactionContext,
  TransacaoObrigatoriaError,
} from '../../../../src/infrastructure/database/prisma-transaction.context.js';

function criarPrismaFalso() {
  const transacao = { nome: 'transacao' };

  const prisma = {
    nome: 'prisma',
    $transaction: vi.fn(
      async (trabalho: (cliente: unknown) => Promise<unknown>) =>
        trabalho(transacao),
    ),
  };

  return { prisma, transacao };
}

describe('PrismaTransactionContext', () => {
  it('usa o cliente padrão fora de uma transação', () => {
    const { prisma } = criarPrismaFalso();
    const contexto = new PrismaTransactionContext(
      prisma as unknown as PrismaService,
    );

    expect(contexto.cliente).toBe(prisma);
    expect(contexto.emTransacao()).toBe(false);
  });

  it('usa o cliente da transação dentro de executar', async () => {
    const { prisma, transacao } = criarPrismaFalso();
    const contexto = new PrismaTransactionContext(
      prisma as unknown as PrismaService,
    );

    const clienteUsado = await contexto.executar(async () => contexto.cliente);

    expect(clienteUsado).toBe(transacao);
    expect(contexto.cliente).toBe(prisma);
  });

  it('reaproveita a transação aberta em chamadas aninhadas', async () => {
    const { prisma, transacao } = criarPrismaFalso();
    const contexto = new PrismaTransactionContext(
      prisma as unknown as PrismaService,
    );

    const clienteInterno = await contexto.executar(() =>
      contexto.executar(async () => contexto.cliente),
    );

    expect(clienteInterno).toBe(transacao);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('exige uma transação ativa para o cliente transacional', async () => {
    const { prisma, transacao } = criarPrismaFalso();
    const contexto = new PrismaTransactionContext(
      prisma as unknown as PrismaService,
    );

    expect(() => contexto.clienteTransacional).toThrow(
      TransacaoObrigatoriaError,
    );

    const clienteUsado = await contexto.executar(
      async () => contexto.clienteTransacional,
    );

    expect(clienteUsado).toBe(transacao);
  });

  it('propaga o erro do trabalho para que a transação seja desfeita', async () => {
    const { prisma } = criarPrismaFalso();
    const contexto = new PrismaTransactionContext(
      prisma as unknown as PrismaService,
    );

    await expect(
      contexto.executar(async () => {
        throw new Error('falha no trabalho');
      }),
    ).rejects.toThrow('falha no trabalho');
  });
});
