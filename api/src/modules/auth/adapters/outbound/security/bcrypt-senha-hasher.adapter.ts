import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { SenhaHasherPort } from '../../../application/ports/senha-hasher.port.js';

@Injectable()
export class BcryptSenhaHasherAdapter implements SenhaHasherPort {
  async verificar(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}
