import { Leitor } from '../../../domain/entities/leitor.entity.js';

export const LEITOR_REPOSITORY = Symbol('LeitorRepository');

export interface LeitorRepository {
  buscarPorId(id: string): Promise<Leitor | null>;
}
