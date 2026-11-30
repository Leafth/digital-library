import { CredenciaisInvalidasError } from '../errors/credenciais-invalidas.error.js';
import { SenhaHasherPort } from '../ports/senha-hasher.port.js';
import { TokenPort } from '../ports/token.port.js';
import { UsuarioRepositoryPort } from '../ports/usuario.repository.port.js';

export interface LoginInput {
  email: string;
  senha: string;
}

export interface LoginOutput {
  accessToken: string;
}

export class LoginUseCase {
  constructor(
    private readonly usuarios: UsuarioRepositoryPort,
    private readonly senhaHasher: SenhaHasherPort,
    private readonly token: TokenPort,
  ) {}

  async executar(input: LoginInput): Promise<LoginOutput> {
    const usuario = await this.usuarios.buscarPorEmail(input.email.trim());

    if (!usuario) {
      throw new CredenciaisInvalidasError();
    }

    const senhaValida = await this.senhaHasher.verificar(
      input.senha,
      usuario.senhaHash,
    );

    if (!senhaValida) {
      throw new CredenciaisInvalidasError();
    }

    const accessToken = await this.token.gerar({
      sub: usuario.id,
      perfil: usuario.perfil,
    });

    return { accessToken };
  }
}
