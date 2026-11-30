import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';
import {
  EMPRESTIMO_REPOSITORY,
  EmprestimoRepository,
} from './application/ports/repositories/emprestimo.repository.js';
import {
  EXEMPLAR_REPOSITORY,
  ExemplarRepository,
} from './application/ports/repositories/exemplar.repository.js';
import {
  LEITOR_REPOSITORY,
  LeitorRepository,
} from './application/ports/repositories/leitor.repository.js';
import {
  RESERVA_REPOSITORY,
  ReservaRepository,
} from './application/ports/repositories/reserva.repository.js';
import { RELOGIO, Relogio } from './application/ports/relogio.port.js';
import {
  UNIT_OF_WORK,
  UnitOfWork,
} from './application/ports/unit-of-work.port.js';
import { RealizarEmprestimoUseCase } from './application/use-cases/realizar-emprestimo.use-case.js';
import { RegistrarDevolucaoUseCase } from './application/use-cases/registrar-devolucao.use-case.js';
import { EmprestimosController } from './adapters/inbound/http/emprestimos.controller.js';
import { RelogioSistema } from './adapters/outbound/clock/relogio-sistema.adapter.js';
import { PrismaEmprestimoRepository } from './adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from './adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from './adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from './adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from './adapters/outbound/persistence/prisma-unit-of-work.adapter.js';
import { FilaReservas } from './domain/services/fila-reservas.service.js';
import { PoliticaEmprestimo } from './domain/services/politica-emprestimo.service.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [EmprestimosController],
  providers: [
    { provide: LEITOR_REPOSITORY, useClass: PrismaLeitorRepository },
    { provide: EMPRESTIMO_REPOSITORY, useClass: PrismaEmprestimoRepository },
    { provide: EXEMPLAR_REPOSITORY, useClass: PrismaExemplarRepository },
    { provide: RESERVA_REPOSITORY, useClass: PrismaReservaRepository },
    { provide: UNIT_OF_WORK, useClass: PrismaUnitOfWork },
    { provide: RELOGIO, useClass: RelogioSistema },
    {
      provide: RealizarEmprestimoUseCase,
      useFactory: (
        leitores: LeitorRepository,
        exemplares: ExemplarRepository,
        emprestimos: EmprestimoRepository,
        reservas: ReservaRepository,
        unitOfWork: UnitOfWork,
        relogio: Relogio,
      ) =>
        new RealizarEmprestimoUseCase(
          leitores,
          exemplares,
          emprestimos,
          reservas,
          unitOfWork,
          relogio,
          new PoliticaEmprestimo(),
          new FilaReservas(),
        ),
      inject: [
        LEITOR_REPOSITORY,
        EXEMPLAR_REPOSITORY,
        EMPRESTIMO_REPOSITORY,
        RESERVA_REPOSITORY,
        UNIT_OF_WORK,
        RELOGIO,
      ],
    },
    {
      provide: RegistrarDevolucaoUseCase,
      useFactory: (
        emprestimos: EmprestimoRepository,
        exemplares: ExemplarRepository,
        reservas: ReservaRepository,
        unitOfWork: UnitOfWork,
        relogio: Relogio,
      ) =>
        new RegistrarDevolucaoUseCase(
          emprestimos,
          exemplares,
          reservas,
          unitOfWork,
          relogio,
          new FilaReservas(),
        ),
      inject: [
        EMPRESTIMO_REPOSITORY,
        EXEMPLAR_REPOSITORY,
        RESERVA_REPOSITORY,
        UNIT_OF_WORK,
        RELOGIO,
      ],
    },
  ],
})
export class EmprestimosModule {}
