import { Injectable } from '@nestjs/common';
import { Relogio } from '../../../application/ports/relogio.port.js';

@Injectable()
export class RelogioSistema implements Relogio {
  agora(): Date {
    return new Date();
  }
}
