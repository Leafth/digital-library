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
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AuthController } from '../../src/modules/auth/adapters/inbound/http/auth.controller.js';
import { LoginUseCase } from '../../src/modules/auth/application/use-cases/login.use-case.js';
import { CredenciaisInvalidasError } from '../../src/modules/auth/application/errors/credenciais-invalidas.error.js';

describe('AuthController (HTTP)', () => {
  let app: INestApplication;

  const executar = vi.fn();

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: LoginUseCase,
          useValue: { executar },
        },
      ],
    }).compile();

    app = modulo.createNestApplication();

    await app.init();
  });

  beforeEach(() => {
    executar.mockReset();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('retorna 200 e accessToken para credenciais válidas', async () => {
    executar.mockResolvedValue({
      accessToken: 'jwt-de-teste',
    });

    const resposta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'leitor@example.com',
        senha: 'senha-correta',
      })
      .expect(200);

    expect(resposta.body).toEqual({
      accessToken: 'jwt-de-teste',
    });

    expect(executar).toHaveBeenCalledWith({
      email: 'leitor@example.com',
      senha: 'senha-correta',
    });
  });

  it('retorna 401 para credenciais inválidas', async () => {
    executar.mockRejectedValue(new CredenciaisInvalidasError());

    const resposta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'leitor@example.com',
        senha: 'incorreta',
      })
      .expect(401);

    expect(resposta.body.message).toBe('E-mail ou senha inválidos.');
  });

  it('retorna 400 para e-mail inválido', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'email-invalido',
        senha: '123456',
      })
      .expect(400);

    expect(executar).not.toHaveBeenCalled();
  });

  it('retorna 400 para senha vazia', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'leitor@example.com',
        senha: '',
      })
      .expect(400);

    expect(executar).not.toHaveBeenCalled();
  });
});
