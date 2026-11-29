import { Injectable } from '@nestjs/common';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { ExemplarRepository } from '../../../application/ports/repositories/exemplar.repository.js';
import { Exemplar } from '../../../domain/entities/exemplar.entity.js';
import { ExemplarMapper } from './mappers/exemplar.mapper.js';

@Injectable()
export class PrismaExemplarRepository implements ExemplarRepository {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  async buscarPorIdComBloqueio(id: string): Promise<Exemplar | null> {
    const cliente = this.contexto.clienteTransacional;

    await cliente.$queryRaw`SELECT 1 FROM "exemplares" WHERE "id" = ${id}::uuid FOR UPDATE`;

    const registro = await cliente.exemplar.findUnique({ where: { id } });

    return registro ? ExemplarMapper.paraDominio(registro) : null;
  }

  async salvar(exemplar: Exemplar): Promise<void> {
    const { id, status } = ExemplarMapper.paraPersistencia(exemplar);

    await this.contexto.cliente.exemplar.update({
      where: { id },
      data: { status },
    });
  }
}
