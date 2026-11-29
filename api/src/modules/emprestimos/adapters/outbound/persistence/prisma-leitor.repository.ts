import { Injectable } from '@nestjs/common';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { LeitorRepository } from '../../../application/ports/repositories/leitor.repository.js';
import { Leitor } from '../../../domain/entities/leitor.entity.js';
import { LeitorMapper } from './mappers/leitor.mapper.js';

@Injectable()
export class PrismaLeitorRepository implements LeitorRepository {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  async buscarPorId(id: string): Promise<Leitor | null> {
    const registro = await this.contexto.cliente.leitor.findUnique({
      where: { id },
      include: { usuario: { select: { nome: true, email: true } } },
    });

    return registro ? LeitorMapper.paraDominio(registro) : null;
  }
}
