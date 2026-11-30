import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginUseCase } from '../../../src/modules/auth/application/use-cases/login.use-case.js';
import { CredenciaisInvalidasError } from '../../../src/modules/auth/application/errors/credenciais-invalidas.error.js';

import type { SenhaHasherPort } from '../../../src/modules/auth/application/ports/senha-hasher.port.js';
import type { TokenPort } from '../../../src/modules/auth/application/ports/token.port.js';

import { PerfilUsuario } from '../../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { UsuarioRepository } from '../../../src/modules/auth/application/ports/usuario.repository.js';

describe('LoginUseCase', () => {
  const buscarPorEmail = vi.fn();
  const verificar = vi.fn();
  const gerar = vi.fn();

  const usuarios = {
    buscarPorEmail,
  } as unknown as UsuarioRepository;

  const senhaHasher = {
    verificar,
  } as SenhaHasherPort;

  const token = {
    gerar,
  } as TokenPort;

  const usuario = {
    id: 'usuario-123',
    email: 'leitor@example.com',
    senhaHash: 'hash-armazenado',
    perfil: PerfilUsuario.LEITOR,
  };

  let useCase: LoginUseCase;

  beforeEach(() => {
    vi.resetAllMocks();

    useCase = new LoginUseCase(usuarios, senhaHasher, token);
  });

  it('autentica um usuário com credenciais válidas', async () => {
    buscarPorEmail.mockResolvedValue(usuario);
    verificar.mockResolvedValue(true);
    gerar.mockResolvedValue('jwt-valido');

    const resultado = await useCase.executar({
      email: 'leitor@example.com',
      senha: 'senha-correta',
    });

    expect(buscarPorEmail).toHaveBeenCalledWith('leitor@example.com');

    expect(verificar).toHaveBeenCalledWith('senha-correta', 'hash-armazenado');

    expect(gerar).toHaveBeenCalledWith({
      sub: 'usuario-123',
      perfil: PerfilUsuario.LEITOR,
    });

    expect(resultado).toEqual({
      accessToken: 'jwt-valido',
    });
  });

  it('rejeita um usuário inexistente', async () => {
    buscarPorEmail.mockResolvedValue(null);

    await expect(
      useCase.executar({
        email: 'inexistente@example.com',
        senha: 'qualquer-senha',
      }),
    ).rejects.toThrow(CredenciaisInvalidasError);

    expect(verificar).not.toHaveBeenCalled();
    expect(gerar).not.toHaveBeenCalled();
  });

  it('rejeita uma senha incorreta', async () => {
    buscarPorEmail.mockResolvedValue(usuario);
    verificar.mockResolvedValue(false);

    await expect(
      useCase.executar({
        email: 'leitor@example.com',
        senha: 'senha-incorreta',
      }),
    ).rejects.toThrow(CredenciaisInvalidasError);

    expect(gerar).not.toHaveBeenCalled();
  });
});
