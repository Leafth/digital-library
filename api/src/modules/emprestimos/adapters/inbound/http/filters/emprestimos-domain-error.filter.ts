import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

import { DomainError } from '../../../../domain/errors/domain.error.js';
import {
  EmprestimoEmAtrasoError,
  EmprestimoJaDevolvidoError,
  EmprestimoNaoEncontradoError,
  ExemplarIndisponivelError,
  ExemplarNaoEncontradoError,
  LeitorInativoError,
  LeitorNaoEncontradoError,
  LimiteEmprestimosAtingidoError,
  ReservaPrioritariaError,
} from '../../../../domain/errors/emprestimos.errors.js';

type ClasseDeErro = abstract new (...args: never[]) => DomainError;

const STATUS_POR_ERRO: ReadonlyArray<[ClasseDeErro, HttpStatus]> = [
  [LeitorNaoEncontradoError, HttpStatus.NOT_FOUND],
  [ExemplarNaoEncontradoError, HttpStatus.NOT_FOUND],
  [EmprestimoNaoEncontradoError, HttpStatus.NOT_FOUND],
  [ExemplarIndisponivelError, HttpStatus.CONFLICT],
  [ReservaPrioritariaError, HttpStatus.CONFLICT],
  [EmprestimoJaDevolvidoError, HttpStatus.CONFLICT],
  [LeitorInativoError, HttpStatus.UNPROCESSABLE_ENTITY],
  [LimiteEmprestimosAtingidoError, HttpStatus.UNPROCESSABLE_ENTITY],
  [EmprestimoEmAtrasoError, HttpStatus.UNPROCESSABLE_ENTITY],
];

@Catch(DomainError)
export class EmprestimosDomainErrorFilter implements ExceptionFilter {
  catch(erro: DomainError, host: ArgumentsHost): void {
    const resposta = host.switchToHttp().getResponse<Response>();

    const statusCode =
      STATUS_POR_ERRO.find(([classe]) => erro instanceof classe)?.[1] ??
      HttpStatus.UNPROCESSABLE_ENTITY;

    resposta.status(statusCode).json({
      statusCode,
      error: erro.name,
      message: erro.message,
    });
  }
}
