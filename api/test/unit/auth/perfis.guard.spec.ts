import { describe, expect, it, vi } from 'vitest';

import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { PerfisGuard } from '../../../src/modules/auth/adapters/inbound/http/guards/perfis.guard.js';
import { PerfilUsuario } from '../../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { RequisicaoAutenticada } from '../../../src/modules/auth/adapters/inbound/http/guards/jwt-auth.guard.js';

describe('PerfisGuard', () => {
  const getAllAndOverride = vi.fn();

  const guard = new PerfisGuard({
    getAllAndOverride,
  } as unknown as Reflector);

  function criarContexto(perfil?: PerfilUsuario) {
    const request: RequisicaoAutenticada = {
      headers: {},
      usuario: perfil ? { id: 'usuario-123', perfil } : undefined,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => function handler() {},
      getClass: () => class TestController {},
    } as unknown as ExecutionContext;
  }

  it('permite acesso ao perfil autorizado', () => {
    getAllAndOverride.mockReturnValue([PerfilUsuario.BIBLIOTECARIO]);

    const contexto = criarContexto(PerfilUsuario.BIBLIOTECARIO);

    expect(guard.canActivate(contexto)).toBe(true);
  });

  it('bloqueia usuário sem o perfil exigido', () => {
    getAllAndOverride.mockReturnValue([PerfilUsuario.BIBLIOTECARIO]);

    const contexto = criarContexto(PerfilUsuario.LEITOR);

    expect(() => guard.canActivate(contexto)).toThrow(ForbiddenException);
  });

  it('rejeita usuário não autenticado', () => {
    getAllAndOverride.mockReturnValue([PerfilUsuario.BIBLIOTECARIO]);

    const contexto = criarContexto();

    expect(() => guard.canActivate(contexto)).toThrow(UnauthorizedException);
  });

  it('permite acesso quando não há restrição de perfil', () => {
    getAllAndOverride.mockReturnValue(undefined);

    const contexto = criarContexto(PerfilUsuario.LEITOR);

    expect(guard.canActivate(contexto)).toBe(true);
  });

  it('permite acesso quando o perfil está entre os autorizados', () => {
    getAllAndOverride.mockReturnValue([
      PerfilUsuario.LEITOR,
      PerfilUsuario.BIBLIOTECARIO,
    ]);

    const contexto = criarContexto(PerfilUsuario.LEITOR);

    expect(guard.canActivate(contexto)).toBe(true);
  });
});
