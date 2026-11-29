import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

export type PrismaCliente = Prisma.TransactionClient;

@Injectable()
export class PrismaTransactionContext {
  private readonly armazenamento = new AsyncLocalStorage<PrismaCliente>();

  constructor(private readonly prisma: PrismaService) {}

  get cliente(): PrismaCliente {
    return this.armazenamento.getStore() ?? this.prisma;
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
