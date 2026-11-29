import { Injectable } from '@nestjs/common';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { ReservaRepository } from '../../../application/ports/repositories/reserva.repository.js';
import { Reserva } from '../../../domain/entities/reserva.entity.js';
import { StatusReserva } from '../../../domain/enums/status-reserva.enum.js';
import { ReservaMapper } from './mappers/reserva.mapper.js';

@Injectable()
export class PrismaReservaRepository implements ReservaRepository {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  async listarAtivasPorObra(obraId: string): Promise<Reserva[]> {
    const registros = await this.contexto.cliente.reserva.findMany({
      where: {
        obraId,
        status: {
          in: [StatusReserva.PENDENTE, StatusReserva.AGUARDANDO_RETIRADA],
        },
      },
      orderBy: [{ dataSolicitacao: 'asc' }, { id: 'asc' }],
    });

    return registros.map((registro) => ReservaMapper.paraDominio(registro));
  }

  async salvar(reserva: Reserva): Promise<void> {
    const { id, status, prazoRetirada } =
      ReservaMapper.paraPersistencia(reserva);

    await this.contexto.cliente.reserva.update({
      where: { id },
      data: { status, prazoRetirada },
    });
  }
}
