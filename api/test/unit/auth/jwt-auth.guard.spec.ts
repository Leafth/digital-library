import { describe, expect, it, vi } from 'vitest';

import { ExecutionContext, UnauthorizedException } from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import {
  JwtAuthGuard,
  RequisicaoAutenticada,
} from '../../../src/modules/auth/adapters/inbound/http/guards/jwt-auth.guard.js';
import { PerfilUsuario } from '../../../src/modules/auth/domain/enums/perfil-usuario.enum.js';

describe('JwtAuthGuard', () => {
  const verifyAsync = vi.fn();

  const guard = new JwtAuthGuard({
    verifyAsync,
  } as unknown as JwtService);

  function criarContexto(authorization?: string) {
    const request: RequisicaoAutenticada = {
      headers: { authorization },
    };

    const contexto = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return { contexto, request };
  }

  it('autentica um token válido', async () => {
    verifyAsync.mockResolvedValue({
      sub: 'usuario-123',
      perfil: PerfilUsuario.LEITOR,
    });

    const { contexto, request } = criarContexto('Bearer token-valido');

    await expect(guard.canActivate(contexto)).resolves.toBe(true);

    expect(verifyAsync).toHaveBeenCalledWith('token-valido');

    expect(request.usuario).toEqual({
      id: 'usuario-123',
      perfil: PerfilUsuario.LEITOR,
    });
  });

  it('rejeita requisição sem token', async () => {
    const { contexto } = criarContexto();

    await expect(guard.canActivate(contexto)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita token com formato incorreto', async () => {
    const { contexto } = criarContexto('Basic credenciais');

    await expect(guard.canActivate(contexto)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita token expirado ou inválido', async () => {
    verifyAsync.mockRejectedValue(new Error('jwt expired'));

    const { contexto } = criarContexto('Bearer token-expirado');

    await expect(guard.canActivate(contexto)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita payload sem identificador', async () => {
    verifyAsync.mockResolvedValue({
      perfil: PerfilUsuario.LEITOR,
    });

    const { contexto } = criarContexto('Bearer token-incompleto');

    await expect(guard.canActivate(contexto)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejeita payload com perfil desconhecido', async () => {
    verifyAsync.mockResolvedValue({
      sub: 'usuario-123',
      perfil: 'ADMIN_DESCONHECIDO',
    });

    const { contexto } = criarContexto('Bearer token-invalido');

    await expect(guard.canActivate(contexto)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
