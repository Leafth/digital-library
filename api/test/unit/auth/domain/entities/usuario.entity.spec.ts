import { describe, expect, it } from 'vitest';

import { PerfilUsuario } from '../../../../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { Usuario } from '../../../../../src/modules/auth/domain/entities/usuario.entity.js';

describe('Usuario', () => {
  function criarUsuario(perfil: PerfilUsuario = PerfilUsuario.LEITOR): Usuario {
    return new Usuario({
      id: 'usuario-1',
      nome: 'João Silva',
      email: 'joao@example.com',
      senhaHash: 'hash-de-teste',
      perfil,
    });
  }

  describe('identificação', () => {
    it('deve representar os dados do usuário', () => {
      const usuario = criarUsuario();

      expect(usuario.id).toBe('usuario-1');
      expect(usuario.nome).toBe('João Silva');
      expect(usuario.email).toBe('joao@example.com');
      expect(usuario.senhaHash).toBe('hash-de-teste');
      expect(usuario.perfil).toBe(PerfilUsuario.LEITOR);
    });
  });

  describe('possuiPerfil', () => {
    it('deve identificar um usuário com perfil de leitor', () => {
      const usuario = criarUsuario(PerfilUsuario.LEITOR);

      expect(usuario.possuiPerfil(PerfilUsuario.LEITOR)).toBe(true);
    });

    it('deve identificar um usuário com perfil de bibliotecário', () => {
      const usuario = criarUsuario(PerfilUsuario.BIBLIOTECARIO);

      expect(usuario.possuiPerfil(PerfilUsuario.BIBLIOTECARIO)).toBe(true);
    });

    it('não deve reconhecer um leitor como bibliotecário', () => {
      const usuario = criarUsuario(PerfilUsuario.LEITOR);

      expect(usuario.possuiPerfil(PerfilUsuario.BIBLIOTECARIO)).toBe(false);
    });

    it('não deve reconhecer um bibliotecário como leitor', () => {
      const usuario = criarUsuario(PerfilUsuario.BIBLIOTECARIO);

      expect(usuario.possuiPerfil(PerfilUsuario.LEITOR)).toBe(false);
    });
  });

  describe('encapsulamento', () => {
    it('deve preservar os dados originais do usuário', () => {
      const dados = {
        id: 'usuario-1',
        nome: 'João Silva',
        email: 'joao@example.com',
        senhaHash: 'hash-de-teste',
        perfil: PerfilUsuario.LEITOR,
      };

      const usuario = new Usuario(dados);

      dados.nome = 'Outro nome';
      dados.senhaHash = 'outro-hash';
      dados.perfil = PerfilUsuario.BIBLIOTECARIO;

      expect(usuario.nome).toBe('João Silva');
      expect(usuario.senhaHash).toBe('hash-de-teste');
      expect(usuario.perfil).toBe(PerfilUsuario.LEITOR);
    });
  });
});
