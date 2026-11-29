import { StatusEmprestimo } from '../enums/status-emprestimo.enum.js';
import { EmprestimoJaDevolvidoError } from '../errors/emprestimos.errors.js';

export interface EmprestimoProps {
  id: string;
  leitorId: string;
  exemplarId: string;
  dataEmprestimo: Date;
  dataPrevistaDevolucao: Date;
  dataDevolucao: Date | null;
  status: StatusEmprestimo;
}

export type CriarEmprestimoProps = Omit<
  EmprestimoProps,
  'status' | 'dataDevolucao'
>;

export class Emprestimo {
  constructor(private readonly props: EmprestimoProps) {
    this.props = {
      ...props,
      dataEmprestimo: new Date(props.dataEmprestimo),
      dataPrevistaDevolucao: new Date(props.dataPrevistaDevolucao),
      dataDevolucao: props.dataDevolucao ? new Date(props.dataDevolucao) : null,
    };
  }

  static criar(props: CriarEmprestimoProps): Emprestimo {
    return new Emprestimo({
      ...props,
      dataDevolucao: null,
      status: StatusEmprestimo.ATIVO,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get leitorId(): string {
    return this.props.leitorId;
  }

  get exemplarId(): string {
    return this.props.exemplarId;
  }

  get dataEmprestimo(): Date {
    return new Date(this.props.dataEmprestimo);
  }

  get dataPrevistaDevolucao(): Date {
    return new Date(this.props.dataPrevistaDevolucao);
  }

  get dataDevolucao(): Date | null {
    return this.props.dataDevolucao ? new Date(this.props.dataDevolucao) : null;
  }

  get status(): StatusEmprestimo {
    return this.props.status;
  }

  estaAtivo(): boolean {
    return this.props.status === StatusEmprestimo.ATIVO;
  }

  estaAtrasado(dataReferencia: Date): boolean {
    return (
      this.estaAtivo() &&
      dataReferencia.getTime() > this.props.dataPrevistaDevolucao.getTime()
    );
  }

  devolver(dataDevolucao: Date): void {
    if (!this.estaAtivo()) {
      throw new EmprestimoJaDevolvidoError();
    }

    this.props.dataDevolucao = new Date(dataDevolucao);
    this.props.status = StatusEmprestimo.DEVOLVIDO;
  }
}
