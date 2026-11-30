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
import { RegistrarDevolucaoUseCase } from '../../src/modules/emprestimos/application/use-cases/registrar-devolucao.use-case.js';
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

  it('completa empréstimo e devolução sem reservas e rejeita duplicata', async () => {
    const criado = await emprestar(leitorId).expect(201);
    const rota = `/emprestimos/${criado.body.id}/devolucao`;
    const devolvido = await request(app.getHttpServer())
      .patch(rota)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(devolvido.body).toMatchObject({
      status: 'DEVOLVIDO',
      reservaId: null,
      dataDevolucao: AGORA.toISOString(),
    });
    const salvo = await prisma.emprestimo.findUniqueOrThrow({
      where: { id: criado.body.id },
    });
    expect(salvo.status).toBe('DEVOLVIDO');
    expect(salvo.dataDevolucao).toEqual(AGORA);
    expect(await statusExemplar()).toBe('DISPONIVEL');
    await request(app.getHttpServer())
      .patch(rota)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);
  });

  it('destina o exemplar à primeira reserva pendente e permite a retirada', async () => {
    const criado = await emprestar(leitorId).expect(201);
    const primeira = await prisma.reserva.create({
      data: {
        obraId,
        leitorId: outroLeitorId,
        dataSolicitacao: new Date('2026-11-26T12:00:00.000Z'),
      },
    });
    const terceiroLeitorId = await criarLeitor('carla@example.com');
    const segunda = await prisma.reserva.create({
      data: {
        obraId,
        leitorId: terceiroLeitorId,
        dataSolicitacao: new Date('2026-11-27T12:00:00.000Z'),
      },
    });
    const devolvido = await request(app.getHttpServer())
      .patch(`/emprestimos/${criado.body.id}/devolucao`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(devolvido.body.reservaId).toBe(primeira.id);
    expect(await statusExemplar()).toBe('RESERVADO');
    expect(
      (await prisma.reserva.findUniqueOrThrow({ where: { id: primeira.id } }))
        .status,
    ).toBe('AGUARDANDO_RETIRADA');
    expect(
      (await prisma.reserva.findUniqueOrThrow({ where: { id: segunda.id } }))
        .status,
    ).toBe('PENDENTE');
    await emprestar(outroLeitorId).expect(201);
    expect(await statusExemplar()).toBe('EMPRESTADO');
    expect(
      (await prisma.reserva.findUniqueOrThrow({ where: { id: primeira.id } }))
        .status,
    ).toBe('ATENDIDA');
  });

  it('desfaz a devolução quando a atualização da reserva falha', async () => {
    const criado = await emprestar(leitorId).expect(201);
    const reserva = await prisma.reserva.create({
      data: { obraId, leitorId: outroLeitorId },
    });
    const contexto = new PrismaTransactionContext(prisma);
    const reservasComFalha = new PrismaReservaRepository(contexto);
    reservasComFalha.salvar = () => Promise.reject(new Error('falha simulada'));
    const useCase = new RegistrarDevolucaoUseCase(
      new PrismaEmprestimoRepository(contexto),
      new PrismaExemplarRepository(contexto),
      reservasComFalha,
      new PrismaUnitOfWork(contexto),
      { agora: () => new Date(AGORA) },
      new FilaReservas(),
    );

    await expect(useCase.executar(criado.body.id)).rejects.toThrow(
      'falha simulada',
    );
    const salvo = await prisma.emprestimo.findUniqueOrThrow({
      where: { id: criado.body.id },
    });
    expect(salvo.status).toBe('ATIVO');
    expect(salvo.dataDevolucao).toBeNull();
    expect(await statusExemplar()).toBe('EMPRESTADO');
    expect(
      (await prisma.reserva.findUniqueOrThrow({ where: { id: reserva.id } }))
        .status,
    ).toBe('PENDENTE');
  });
});
