import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import {
  USUARIO_REPOSITORY,
  UsuarioRepository,
} from './application/ports/usuario.repository.js';
import { PrismaUsuarioRepository } from './adapters/outbound/persistence/prisma-usuario.repository.js';
import { PrismaTransactionContext } from '../../infrastructure/database/prisma-transaction.context.js';
import { BcryptSenhaHasherAdapter } from './adapters/outbound/security/bcrypt-senha-hasher.adapter.js';
import { JwtTokenAdapter } from './adapters/outbound/security/jwt-token.adapter.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { SenhaHasherPort } from './application/ports/senha-hasher.port.js';
import { TokenPort } from './application/ports/token.port.js';

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: USUARIO_REPOSITORY,
      useFactory: (contexto: PrismaTransactionContext) =>
        new PrismaUsuarioRepository(contexto),
      inject: [PrismaTransactionContext],
    },

    BcryptSenhaHasherAdapter,
    JwtTokenAdapter,

    {
      provide: LoginUseCase,
      useFactory: (
        usuarios: UsuarioRepository,
        senhaHasher: SenhaHasherPort,
        token: TokenPort,
      ) => new LoginUseCase(usuarios, senhaHasher, token),
      inject: [USUARIO_REPOSITORY, BcryptSenhaHasherAdapter, JwtTokenAdapter],
    },
  ],
  exports: [LoginUseCase],
})
export class AuthModule {}
