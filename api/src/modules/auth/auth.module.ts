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
import { AuthController } from './adapters/inbound/http/auth.controller.js';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from './adapters/inbound/http/guards/jwt-auth.guard.js';
import { RolesGuard } from './adapters/inbound/http/guards/roles.guard.js';

@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: '1h',
        },
      }),
    }),
  ],
  controllers: [AuthController],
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

    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [JwtModule, LoginUseCase, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
