import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  TokenPayload,
  TokenPort,
} from '../../../application/ports/token.port.js';

@Injectable()
export class JwtTokenAdapter implements TokenPort {
  constructor(private readonly jwtService: JwtService) {}

  async gerar(payload: TokenPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }
}
