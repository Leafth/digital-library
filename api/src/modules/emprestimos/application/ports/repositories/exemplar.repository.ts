import { Exemplar } from '../../../domain/entities/exemplar.entity.js';

export const EXEMPLAR_REPOSITORY = Symbol('ExemplarRepository');

export interface ExemplarRepository {
  buscarPorIdComBloqueio(id: string): Promise<Exemplar | null>;

  salvar(exemplar: Exemplar): Promise<void>;
}
