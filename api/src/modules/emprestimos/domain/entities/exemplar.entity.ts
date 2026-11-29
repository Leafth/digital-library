import { StatusExemplar } from '../enums/status-exemplar.enum.js';

import {
  ExemplarIndisponivelError,
  ReservaPrioritariaError,
} from '../errors/emprestimos.errors.js';

export interface ExemplarProps {
  id: string;
  obraId: string;
  status: StatusExemplar;
}

export class Exemplar {
  constructor(private readonly props: ExemplarProps) {
    this.props = { ...props };
  }

  get id(): string {
    return this.props.id;
  }

  get obraId(): string {
    return this.props.obraId;
  }

  get status(): StatusExemplar {
    return this.props.status;
  }

  estaDisponivel(): boolean {
    return this.props.status === StatusExemplar.DISPONIVEL;
  }

  estaReservado(): boolean {
    return this.props.status === StatusExemplar.RESERVADO;
  }

  emprestar(leitorId: string, leitorPrioritarioId?: string): void {
    if (!this.estaDisponivel() && !this.estaReservado()) {
      throw new ExemplarIndisponivelError();
    }

    if (leitorPrioritarioId !== undefined && leitorPrioritarioId !== leitorId) {
      throw new ReservaPrioritariaError();
    }

    if (this.estaReservado() && leitorPrioritarioId === undefined) {
      throw new ExemplarIndisponivelError();
    }

    this.props.status = StatusExemplar.EMPRESTADO;
  }

  disponibilizar(): void {
    if (this.props.status !== StatusExemplar.EMPRESTADO) {
      throw new ExemplarIndisponivelError();
    }

    this.props.status = StatusExemplar.DISPONIVEL;
  }

  reservar(): void {
    if (this.props.status !== StatusExemplar.EMPRESTADO) {
      throw new ExemplarIndisponivelError();
    }

    this.props.status = StatusExemplar.RESERVADO;
  }
}
