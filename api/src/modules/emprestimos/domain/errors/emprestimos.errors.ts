import { DomainError } from './domain.error.js';

export class LeitorInativoError extends DomainError {
  constructor() {
    super('O leitor não está ativo.');
  }
}

export class LimiteEmprestimosAtingidoError extends DomainError {
  constructor() {
    super('O leitor atingiu o limite de empréstimos ativos.');
  }
}

export class EmprestimoEmAtrasoError extends DomainError {
  constructor() {
    super('O leitor possui empréstimos em atraso.');
  }
}

export class ExemplarIndisponivelError extends DomainError {
  constructor() {
    super('O exemplar não está disponível para empréstimo.');
  }
}

export class ReservaPrioritariaError extends DomainError {
  constructor() {
    super('Existe uma reserva prioritária para outro leitor.');
  }
}

export class EmprestimoNaoEncontradoError extends DomainError {
  constructor() {
    super('Empréstimo não encontrado.');
  }
}

export class EmprestimoJaDevolvidoError extends DomainError {
  constructor() {
    super('O empréstimo já foi devolvido.');
  }
}

export class ExemplarNaoEncontradoError extends DomainError {
  constructor() {
    super('Exemplar não encontrado.');
  }
}

export class ReservaTransicaoInvalidaError extends DomainError {
  constructor() {
    super('A reserva não permite essa transição de estado.');
  }
}
