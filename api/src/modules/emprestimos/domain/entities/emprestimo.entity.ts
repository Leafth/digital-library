import { StatusEmprestimo } from '../enums/status-emprestimo.enum.js';

import {
  EmprestimoJaDevolvidoError,
  DataEmprestimoInvalidaError,
  PrazoDevolucaoInvalidoError,
  DataDevolucaoInvalidaError,
  EstadoEmprestimoInvalidoError,
} from '../errors/emprestimos.errors.js';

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
    this.validarInvariantes(props);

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

    this.validarDataDevolucao(dataDevolucao, this.props.dataEmprestimo);

    this.props.dataDevolucao = new Date(dataDevolucao);
    this.props.status = StatusEmprestimo.DEVOLVIDO;
  }

  private validarInvariantes(props: EmprestimoProps): void {
    if (Number.isNaN(props.dataEmprestimo.getTime())) {
      throw new DataEmprestimoInvalidaError();
    }

    if (
      Number.isNaN(props.dataPrevistaDevolucao.getTime()) ||
      props.dataPrevistaDevolucao.getTime() < props.dataEmprestimo.getTime()
    ) {
      throw new PrazoDevolucaoInvalidoError();
    }

    if (
      (props.status === StatusEmprestimo.ATIVO &&
        props.dataDevolucao !== null) ||
      (props.status === StatusEmprestimo.DEVOLVIDO &&
        props.dataDevolucao === null)
    ) {
      throw new EstadoEmprestimoInvalidoError();
    }

    if (props.dataDevolucao !== null) {
      this.validarDataDevolucao(props.dataDevolucao, props.dataEmprestimo);
    }
  }

  private validarDataDevolucao(
    dataDevolucao: Date,
    dataEmprestimo: Date,
  ): void {
    if (
      Number.isNaN(dataDevolucao.getTime()) ||
      dataDevolucao.getTime() < dataEmprestimo.getTime()
    ) {
      throw new DataDevolucaoInvalidaError();
    }
  }
}
