import { Test } from '@nestjs/testing';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { USUARIO_REPOSITORY } from '../../src/modules/auth/application/ports/usuario.repository.js';
import { PrismaUsuarioRepository } from '../../src/modules/auth/adapters/outbound/persistence/prisma-usuario.repository.js';
import { EmprestimosModule } from '../../src/modules/emprestimos/emprestimos.module.js';
import { EMPRESTIMO_REPOSITORY } from '../../src/modules/emprestimos/application/ports/repositories/emprestimo.repository.js';
import { EXEMPLAR_REPOSITORY } from '../../src/modules/emprestimos/application/ports/repositories/exemplar.repository.js';
import { LEITOR_REPOSITORY } from '../../src/modules/emprestimos/application/ports/repositories/leitor.repository.js';
import { RESERVA_REPOSITORY } from '../../src/modules/emprestimos/application/ports/repositories/reserva.repository.js';
import { UNIT_OF_WORK } from '../../src/modules/emprestimos/application/ports/unit-of-work.port.js';
import { PrismaEmprestimoRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-unit-of-work.adapter.js';
import { randomBytes } from 'node:crypto';
import { vi } from 'vitest';

describe('Providers de persistência', () => {
  it('resolve as portas para os adaptadores Prisma', async () => {
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));

    try {
      const modulo = await Test.createTestingModule({
        imports: [AuthModule, EmprestimosModule],
      })
        .overrideProvider(PrismaService)
        .useValue({})
        .compile();

      try {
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
      } finally {
        await modulo.close();
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
