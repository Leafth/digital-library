export const RELOGIO = Symbol('Relogio');

export interface Relogio {
  agora(): Date;
}
