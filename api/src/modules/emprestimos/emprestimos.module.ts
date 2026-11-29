import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { EMPRESTIMO_REPOSITORY } from './application/ports/repositories/emprestimo.repository.js';
import { EXEMPLAR_REPOSITORY } from './application/ports/repositories/exemplar.repository.js';
import { LEITOR_REPOSITORY } from './application/ports/repositories/leitor.repository.js';
import { RESERVA_REPOSITORY } from './application/ports/repositories/reserva.repository.js';
import { UNIT_OF_WORK } from './application/ports/unit-of-work.port.js';
import { PrismaEmprestimoRepository } from './adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from './adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from './adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from './adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from './adapters/outbound/persistence/prisma-unit-of-work.adapter.js';

@Module({
  imports: [DatabaseModule],
  providers: [
    { provide: LEITOR_REPOSITORY, useClass: PrismaLeitorRepository },
    { provide: EMPRESTIMO_REPOSITORY, useClass: PrismaEmprestimoRepository },
    { provide: EXEMPLAR_REPOSITORY, useClass: PrismaExemplarRepository },
    { provide: RESERVA_REPOSITORY, useClass: PrismaReservaRepository },
    { provide: UNIT_OF_WORK, useClass: PrismaUnitOfWork },
  ],
})
export class EmprestimosModule {}
