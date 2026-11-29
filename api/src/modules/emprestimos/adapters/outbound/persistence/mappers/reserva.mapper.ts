import { Reserva as ReservaRegistro } from '../../../../../../generated/prisma/client.js';
import { Reserva } from '../../../../domain/entities/reserva.entity.js';
import { StatusReserva } from '../../../../domain/enums/status-reserva.enum.js';

export type ReservaPersistencia = Pick<
  ReservaRegistro,
  'id' | 'obraId' | 'leitorId' | 'dataSolicitacao' | 'prazoRetirada' | 'status'
>;

export class ReservaMapper {
  static paraDominio(registro: ReservaPersistencia): Reserva {
    return new Reserva({
      id: registro.id,
      obraId: registro.obraId,
      leitorId: registro.leitorId,
      dataSolicitacao: registro.dataSolicitacao,
      prazoRetirada: registro.prazoRetirada,
      status: StatusReserva[registro.status],
    });
  }

  static paraPersistencia(reserva: Reserva): ReservaPersistencia {
    return {
      id: reserva.id,
      obraId: reserva.obraId,
      leitorId: reserva.leitorId,
      dataSolicitacao: reserva.dataSolicitacao,
      prazoRetirada: reserva.prazoRetirada,
      status: reserva.status,
    };
  }
}
