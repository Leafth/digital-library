import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { LoginUseCase } from '../../../application/use-cases/login.use-case.js';
import { CredenciaisInvalidasError } from '../../../application/errors/credenciais-invalidas.error.js';

import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly loginUseCase: LoginUseCase) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  async login(@Body() dto: LoginDto) {
    try {
      return await this.loginUseCase.executar({
        email: dto.email,
        senha: dto.senha,
      });
    } catch (error) {
      if (error instanceof CredenciaisInvalidasError) {
        throw new UnauthorizedException('E-mail ou senha inválidos.');
      }

      throw error;
    }
  }
}
