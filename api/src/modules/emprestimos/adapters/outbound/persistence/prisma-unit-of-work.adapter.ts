import { Injectable } from '@nestjs/common';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { UnitOfWork } from '../../../application/ports/unit-of-work.port.js';

@Injectable()
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  executar<T>(trabalho: () => Promise<T>): Promise<T> {
    return this.contexto.executar(trabalho);
  }
}
