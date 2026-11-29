import { Test } from '@nestjs/testing';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { AuthModule } from './auth/auth.module.js';
import { USUARIO_REPOSITORY } from './auth/application/ports/usuario.repository.js';
import { PrismaUsuarioRepository } from './auth/adapters/outbound/persistence/prisma-usuario.repository.js';
import { EmprestimosModule } from './emprestimos/emprestimos.module.js';
import { EMPRESTIMO_REPOSITORY } from './emprestimos/application/ports/repositories/emprestimo.repository.js';
import { EXEMPLAR_REPOSITORY } from './emprestimos/application/ports/repositories/exemplar.repository.js';
import { LEITOR_REPOSITORY } from './emprestimos/application/ports/repositories/leitor.repository.js';
import { RESERVA_REPOSITORY } from './emprestimos/application/ports/repositories/reserva.repository.js';
import { UNIT_OF_WORK } from './emprestimos/application/ports/unit-of-work.port.js';
import { PrismaEmprestimoRepository } from './emprestimos/adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from './emprestimos/adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from './emprestimos/adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from './emprestimos/adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from './emprestimos/adapters/outbound/persistence/prisma-unit-of-work.adapter.js';

describe('Providers de persistência', () => {
  it('resolve as portas para os adaptadores Prisma', async () => {
    const modulo = await Test.createTestingModule({
      imports: [AuthModule, EmprestimosModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    expect(modulo.get(LEITOR_REPOSITORY)).toBeInstanceOf(
      PrismaLeitorRepository,
    );
    expect(modulo.get(EMPRESTIMO_REPOSITORY)).toBeInstanceOf(
      PrismaEmprestimoRepository,
    );
    expect(modulo.get(EXEMPLAR_REPOSITORY)).toBeInstanceOf(
      PrismaExemplarRepository,
    );
    expect(modulo.get(RESERVA_REPOSITORY)).toBeInstanceOf(
      PrismaReservaRepository,
    );
    expect(modulo.get(UNIT_OF_WORK)).toBeInstanceOf(PrismaUnitOfWork);
    expect(modulo.get(USUARIO_REPOSITORY)).toBeInstanceOf(
      PrismaUsuarioRepository,
    );
  });
});
