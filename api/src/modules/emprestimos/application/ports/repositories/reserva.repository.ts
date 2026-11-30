import { Reserva } from '../../../domain/entities/reserva.entity.js';

export const RESERVA_REPOSITORY = Symbol('ReservaRepository');

export interface ReservaRepository {
  listarAtivasPorObra(obraId: string): Promise<Reserva[]>;

  listarAtivasPorObraComBloqueio(obraId: string): Promise<Reserva[]>;

  salvar(reserva: Reserva): Promise<void>;
}
