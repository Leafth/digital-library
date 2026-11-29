import { Reserva } from '../entities/reserva.entity.js';

export class FilaReservas {
  buscarPrioritaria(
    obraId: string,
    reservas: readonly Reserva[],
  ): Reserva | null {
    const reservasAtivas = reservas.filter(
      (reserva) => reserva.obraId === obraId && reserva.estaAtiva(),
    );

    return this.buscarMaisAntiga(reservasAtivas);
  }

  buscarProximaPendente(
    obraId: string,
    reservas: readonly Reserva[],
  ): Reserva | null {
    const reservasPendentes = reservas.filter(
      (reserva) => reserva.obraId === obraId && reserva.estaPendente(),
    );

    return this.buscarMaisAntiga(reservasPendentes);
  }

  private buscarMaisAntiga(reservas: readonly Reserva[]): Reserva | null {
    return (
      [...reservas].sort((a, b) => {
        const diferenca =
          a.dataSolicitacao.getTime() - b.dataSolicitacao.getTime();

        if (diferenca !== 0) {
          return diferenca;
        }

        return a.id.localeCompare(b.id);
      })[0] ?? null
    );
  }
}
