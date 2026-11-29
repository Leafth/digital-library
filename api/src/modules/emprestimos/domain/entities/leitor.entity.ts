import { SituacaoLeitor } from '../enums/situacao-leitor.enum.js';

export interface LeitorProps {
  id: string;
  nome: string;
  email: string;
  situacao: SituacaoLeitor;
}

export class Leitor {
  constructor(private readonly props: LeitorProps) {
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

  get situacao(): SituacaoLeitor {
    return this.props.situacao;
  }

  estaAtivo(): boolean {
    return this.props.situacao === SituacaoLeitor.ATIVO;
  }
}
