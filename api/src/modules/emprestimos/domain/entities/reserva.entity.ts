import { StatusReserva } from '../enums/status-reserva.enum.js';
import { ReservaTransicaoInvalidaError } from '../errors/emprestimos.errors.js';

export interface ReservaProps {
  id: string;
  obraId: string;
  leitorId: string;
  dataSolicitacao: Date;
  prazoRetirada: Date | null;
  status: StatusReserva;
}

export class Reserva {
  constructor(private readonly props: ReservaProps) {
    this.props = {
      ...props,
      dataSolicitacao: new Date(props.dataSolicitacao),
      prazoRetirada: props.prazoRetirada ? new Date(props.prazoRetirada) : null,
    };
  }

  get id(): string {
    return this.props.id;
  }

  get obraId(): string {
    return this.props.obraId;
  }

  get leitorId(): string {
    return this.props.leitorId;
  }

  get dataSolicitacao(): Date {
    return new Date(this.props.dataSolicitacao);
  }

  get prazoRetirada(): Date | null {
    return this.props.prazoRetirada ? new Date(this.props.prazoRetirada) : null;
  }

  get status(): StatusReserva {
    return this.props.status;
  }

  pertenceA(leitorId: string): boolean {
    return this.props.leitorId === leitorId;
  }

  estaPendente(): boolean {
    return this.props.status === StatusReserva.PENDENTE;
  }

  estaAtiva(): boolean {
    return (
      this.props.status === StatusReserva.PENDENTE ||
      this.props.status === StatusReserva.AGUARDANDO_RETIRADA
    );
  }

  atender(): void {
    if (!this.estaAtiva()) {
      throw new ReservaTransicaoInvalidaError();
    }

    this.props.status = StatusReserva.ATENDIDA;
  }

  aguardarRetirada(prazoRetirada: Date | null = null): void {
    if (!this.estaPendente()) {
      throw new ReservaTransicaoInvalidaError();
    }

    this.props.prazoRetirada = prazoRetirada ? new Date(prazoRetirada) : null;

    this.props.status = StatusReserva.AGUARDANDO_RETIRADA;
  }
}
