import 'dotenv/config';
import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';
import { PrismaTransactionContext } from '../../src/infrastructure/database/prisma-transaction.context.js';
import { PerfilUsuario } from '../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { PrismaEmprestimoRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-unit-of-work.adapter.js';
import { RELOGIO } from '../../src/modules/emprestimos/application/ports/relogio.port.js';
import { RealizarEmprestimoUseCase } from '../../src/modules/emprestimos/application/use-cases/realizar-emprestimo.use-case.js';
import { FilaReservas } from '../../src/modules/emprestimos/domain/services/fila-reservas.service.js';
import { PoliticaEmprestimo } from '../../src/modules/emprestimos/domain/services/politica-emprestimo.service.js';
import { EmprestimosModule } from '../../src/modules/emprestimos/emprestimos.module.js';

const urlTeste = process.env['DATABASE_URL_TEST'];

const AGORA = new Date('2026-11-30T12:00:00.000Z');

describe.skipIf(!urlTeste)('POST /emprestimos com PostgreSQL', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

  let leitorId: string;
  let outroLeitorId: string;
  let obraId: string;
  let exemplarId: string;

  async function criarLeitor(email: string): Promise<string> {
    const usuario = await prisma.usuario.create({
      data: {
        nome: email,
        email,
        senhaHash: 'hash-de-teste',
        perfil: PerfilUsuario.LEITOR,
      },
    });

    return (await prisma.leitor.create({ data: { usuarioId: usuario.id } })).id;
  }

  function emprestar(leitor: string) {
    return request(app.getHttpServer())
      .post('/emprestimos')
      .set('Authorization', `Bearer ${token}`)
      .send({ leitorId: leitor, exemplarId });
  }

  async function statusExemplar() {
    return (
      await prisma.exemplar.findUniqueOrThrow({ where: { id: exemplarId } })
    ).status;
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              DATABASE_URL: urlTeste,
              JWT_SECRET: 'segredo-de-teste-integracao',
            }),
          ],
        }),
        EmprestimosModule,
      ],
    })
      .overrideProvider(RELOGIO)
      .useValue({ agora: () => new Date(AGORA) })
      .compile();

    app = modulo.createNestApplication();
    await app.init();

    prisma = modulo.get(PrismaService);
    token = modulo
      .get(JwtService)
      .sign({ sub: randomUUID(), perfil: PerfilUsuario.BIBLIOTECARIO });
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(async () => {
    await prisma.emprestimo.deleteMany();
    await prisma.reserva.deleteMany();
    await prisma.exemplar.deleteMany();
    await prisma.obra.deleteMany();
    await prisma.leitor.deleteMany();
    await prisma.usuario.deleteMany();

    leitorId = await criarLeitor('ana@example.com');
    outroLeitorId = await criarLeitor('bruno@example.com');
    obraId = (
      await prisma.obra.create({
        data: { titulo: 'Dom Casmurro', autor: 'Machado de Assis' },
      })
    ).id;
    exemplarId = (await prisma.exemplar.create({ data: { obraId } })).id;
  });

  it('registra o empréstimo e marca o exemplar como emprestado', async () => {
    const resposta = await emprestar(leitorId).expect(201);

    const salvo = await prisma.emprestimo.findUniqueOrThrow({
      where: { id: resposta.body.id },
    });
    expect(salvo.status).toBe('ATIVO');
    expect(salvo.dataPrevistaDevolucao).toEqual(
      new Date('2026-12-14T12:00:00.000Z'),
    );
    expect(await statusExemplar()).toBe('EMPRESTADO');
  });

  it('em requisições concorrentes pelo mesmo exemplar, apenas uma é aceita', async () => {
    const respostas = await Promise.all([
      emprestar(leitorId),
      emprestar(outroLeitorId),
    ]);

    expect(respostas.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    expect(await prisma.emprestimo.count()).toBe(1);
  });

  it('desfaz todas as alterações se uma escrita falhar no meio da operação', async () => {
    await prisma.exemplar.update({
      where: { id: exemplarId },
      data: { status: 'RESERVADO' },
    });
    await prisma.reserva.create({
      data: { obraId, leitorId, status: 'AGUARDANDO_RETIRADA' },
    });

    const contexto = new PrismaTransactionContext(prisma);
    const reservasComFalha = new PrismaReservaRepository(contexto);
    reservasComFalha.salvar = () => Promise.reject(new Error('falha simulada'));

    const useCase = new RealizarEmprestimoUseCase(
      new PrismaLeitorRepository(contexto),
      new PrismaExemplarRepository(contexto),
      new PrismaEmprestimoRepository(contexto),
      reservasComFalha,
      new PrismaUnitOfWork(contexto),
      { agora: () => new Date(AGORA) },
      new PoliticaEmprestimo(),
      new FilaReservas(),
    );

    await expect(useCase.executar({ leitorId, exemplarId })).rejects.toThrow(
      'falha simulada',
    );

    expect(await prisma.emprestimo.count()).toBe(0);
    expect(await statusExemplar()).toBe('RESERVADO');
  });
});
