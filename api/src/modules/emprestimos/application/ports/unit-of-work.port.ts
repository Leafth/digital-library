export const UNIT_OF_WORK = Symbol('UnitOfWork');

export interface UnitOfWork {
  executar<T>(trabalho: () => Promise<T>): Promise<T>;
}
