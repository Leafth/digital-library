export interface SenhaHasherPort {
  verificar(senha: string, hash: string): Promise<boolean>;
}
