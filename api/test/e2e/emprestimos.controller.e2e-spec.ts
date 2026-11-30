import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { JwtAuthGuard } from '../../src/modules/auth/adapters/inbound/http/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../src/modules/auth/adapters/inbound/http/guards/roles.guard.js';
import { PerfilUsuario } from '../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { EmprestimosController } from '../../src/modules/emprestimos/adapters/inbound/http/emprestimos.controller.js';
import { RealizarEmprestimoUseCase } from '../../src/modules/emprestimos/application/use-cases/realizar-emprestimo.use-case.js';
import { RegistrarDevolucaoUseCase } from '../../src/modules/emprestimos/application/use-cases/registrar-devolucao.use-case.js';
import { StatusEmprestimo } from '../../src/modules/emprestimos/domain/enums/status-emprestimo.enum.js';
import { ExemplarIndisponivelError } from '../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

const LEITOR_ID = '6f1c2d4e-8a3b-4c5d-9e0f-1a2b3c4d5e6f';
const EXEMPLAR_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('EmprestimosController (HTTP)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  const executar = vi.fn();
  const devolver = vi.fn();
  const corpoValido = { leitorId: LEITOR_ID, exemplarId: EXEMPLAR_ID };

  function postar(corpo: object, perfil?: PerfilUsuario) {
    const req = request(app.getHttpServer()).post('/emprestimos').send(corpo);
    return perfil
      ? req.set(
          'Authorization',
          `Bearer ${jwt.sign({ sub: 'usuario-1', perfil })}`,
        )
      : req;
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'segredo-de-teste' })],
      controllers: [EmprestimosController],
      providers: [
        JwtAuthGuard,
        RolesGuard,
        { provide: RealizarEmprestimoUseCase, useValue: { executar } },
        { provide: RegistrarDevolucaoUseCase, useValue: { executar: devolver } },
      ],
    }).compile();

    app = modulo.createNestApplication();
    await app.init();

    jwt = modulo.get(JwtService);
  });

  beforeEach(() => {
    executar.mockReset();
    devolver.mockReset();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('retorna 401 sem token', async () => {
    await postar(corpoValido).expect(401);
  });

  it('retorna 403 para perfil LEITOR', async () => {
    await postar(corpoValido, PerfilUsuario.LEITOR).expect(403);
    expect(executar).not.toHaveBeenCalled();
  });

  it('retorna 201 com o empréstimo criado para BIBLIOTECARIO', async () => {
    executar.mockResolvedValue({
      emprestimoId: 'emprestimo-1',
      leitorId: LEITOR_ID,
      exemplarId: EXEMPLAR_ID,
      dataEmprestimo: new Date('2026-11-30T12:00:00.000Z'),
      dataPrevistaDevolucao: new Date('2026-12-14T12:00:00.000Z'),
      status: StatusEmprestimo.ATIVO,
    });

    const resposta = await postar(
      corpoValido,
      PerfilUsuario.BIBLIOTECARIO,
    ).expect(201);

    expect(resposta.body).toEqual({
      id: 'emprestimo-1',
      leitorId: LEITOR_ID,
      exemplarId: EXEMPLAR_ID,
      dataEmprestimo: '2026-11-30T12:00:00.000Z',
      dataPrevistaDevolucao: '2026-12-14T12:00:00.000Z',
      status: 'ATIVO',
    });
  });

  it('retorna 400 para entrada inválida', async () => {
    await postar(
      { leitorId: 'abc', exemplarId: EXEMPLAR_ID },
      PerfilUsuario.BIBLIOTECARIO,
    ).expect(400);
    expect(executar).not.toHaveBeenCalled();
  });

  it('traduz erro de negócio em resposta HTTP', async () => {
    executar.mockRejectedValue(new ExemplarIndisponivelError());

    const resposta = await postar(
      corpoValido,
      PerfilUsuario.BIBLIOTECARIO,
    ).expect(409);

    expect(resposta.body.error).toBe('ExemplarIndisponivelError');
  });

  it('protege a devolução e retorna o resultado ao bibliotecário', async () => {
    const rota = `/emprestimos/${LEITOR_ID}/devolucao`;
    await request(app.getHttpServer()).patch(rota).expect(401);
    await request(app.getHttpServer()).patch(rota).set(
      'Authorization',
      `Bearer ${jwt.sign({ sub: 'usuario-1', perfil: PerfilUsuario.LEITOR })}`,
    ).expect(403);
    expect(devolver).not.toHaveBeenCalled();

    devolver.mockResolvedValue({
      emprestimoId: LEITOR_ID,
      leitorId: LEITOR_ID,
      exemplarId: EXEMPLAR_ID,
      dataDevolucao: new Date('2026-11-30T12:00:00.000Z'),
      status: StatusEmprestimo.DEVOLVIDO,
      reservaId: null,
    });
    const resposta = await request(app.getHttpServer()).patch(rota).set(
      'Authorization',
      `Bearer ${jwt.sign({ sub: 'usuario-1', perfil: PerfilUsuario.BIBLIOTECARIO })}`,
    ).expect(200);
    expect(resposta.body).toMatchObject({ id: LEITOR_ID, status: 'DEVOLVIDO', reservaId: null });
    expect(devolver).toHaveBeenCalledWith(LEITOR_ID);
  });
});
