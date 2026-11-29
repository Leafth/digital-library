import { Emprestimo } from '../../../domain/entities/emprestimo.entity.js';

export const EMPRESTIMO_REPOSITORY = Symbol('EmprestimoRepository');

export interface EmprestimoRepository {
  buscarPorId(id: string): Promise<Emprestimo | null>;

  buscarPorIdComBloqueio(id: string): Promise<Emprestimo | null>;

  listarAtivosPorLeitor(leitorId: string): Promise<Emprestimo[]>;

  salvar(emprestimo: Emprestimo): Promise<void>;
}
