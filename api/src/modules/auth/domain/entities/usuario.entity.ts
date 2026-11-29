import { PerfilUsuario } from '../enums/perfil-usuario.enum.js';

export interface UsuarioProps {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  perfil: PerfilUsuario;
}

export class Usuario {
  constructor(private readonly props: UsuarioProps) {
    this.props = { ...props };
  }

  get id(): string {
    return this.props.id;
  }

  get nome(): string {
    return this.props.nome;
  }

  get email(): string {
    return this.props.email;
  }

  get senhaHash(): string {
    return this.props.senhaHash;
  }

  get perfil(): PerfilUsuario {
    return this.props.perfil;
  }

  possuiPerfil(perfil: PerfilUsuario): boolean {
    return this.props.perfil === perfil;
  }
}
