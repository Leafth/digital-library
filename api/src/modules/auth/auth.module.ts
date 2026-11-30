import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { USUARIO_REPOSITORY } from './application/ports/usuario.repository.port.js';
import { PrismaUsuarioRepository } from './adapters/outbound/persistence/prisma-usuario.repository.js';

@Module({
  imports: [DatabaseModule],
  providers: [
    { provide: USUARIO_REPOSITORY, useClass: PrismaUsuarioRepository },
  ],
  exports: [USUARIO_REPOSITORY],
})
export class AuthModule {}
