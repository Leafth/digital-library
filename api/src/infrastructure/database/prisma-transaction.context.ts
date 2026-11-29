import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

export type PrismaCliente = Prisma.TransactionClient;

export class TransacaoObrigatoriaError extends Error {
  constructor() {
    super('A operação com bloqueio exige uma transação ativa.');
    this.name = 'TransacaoObrigatoriaError';
  }
}

@Injectable()
export class PrismaTransactionContext {
  private readonly armazenamento = new AsyncLocalStorage<PrismaCliente>();

  constructor(private readonly prisma: PrismaService) {}

  get cliente(): PrismaCliente {
    return this.armazenamento.getStore() ?? this.prisma;
  }

  get clienteTransacional(): PrismaCliente {
    const transacao = this.armazenamento.getStore();

    if (transacao === undefined) {
      throw new TransacaoObrigatoriaError();
    }

    return transacao;
  }

  emTransacao(): boolean {
    return this.armazenamento.getStore() !== undefined;
  }

  async executar<T>(trabalho: () => Promise<T>): Promise<T> {
    if (this.emTransacao()) {
      return trabalho();
    }

    return this.prisma.$transaction((transacao) =>
      this.armazenamento.run(transacao, trabalho),
    );
  }
}
