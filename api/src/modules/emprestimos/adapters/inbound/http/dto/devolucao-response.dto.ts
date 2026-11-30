import type { RegistrarDevolucaoOutput } from '../../../../application/use-cases/registrar-devolucao.use-case.js';

export class DevolucaoResponseDto {
  id!: string;
  leitorId!: string;
  exemplarId!: string;
  dataDevolucao!: string;
  status!: string;
  reservaId!: string | null;

  static deSaida(saida: RegistrarDevolucaoOutput): DevolucaoResponseDto {
    return {
      id: saida.emprestimoId,
      leitorId: saida.leitorId,
      exemplarId: saida.exemplarId,
      dataDevolucao: saida.dataDevolucao.toISOString(),
      status: saida.status,
      reservaId: saida.reservaId,
    };
  }
}
