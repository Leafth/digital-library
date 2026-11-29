import { Injectable } from '@nestjs/common';
import { PrismaTransactionContext } from '../../../../../infrastructure/database/prisma-transaction.context.js';
import { EmprestimoRepository } from '../../../application/ports/repositories/emprestimo.repository.js';
import { Emprestimo } from '../../../domain/entities/emprestimo.entity.js';
import { StatusEmprestimo } from '../../../domain/enums/status-emprestimo.enum.js';
import { EmprestimoMapper } from './mappers/emprestimo.mapper.js';

@Injectable()
export class PrismaEmprestimoRepository implements EmprestimoRepository {
  constructor(private readonly contexto: PrismaTransactionContext) {}

  async buscarPorId(id: string): Promise<Emprestimo | null> {
    const registro = await this.contexto.cliente.emprestimo.findUnique({
      where: { id },
    });

    return registro ? EmprestimoMapper.paraDominio(registro) : null;
  }

  async buscarPorIdComBloqueio(id: string): Promise<Emprestimo | null> {
    const cliente = this.contexto.clienteTransacional;

    await cliente.$queryRaw`SELECT 1 FROM "emprestimos" WHERE "id" = ${id}::uuid FOR UPDATE`;

    const registro = await cliente.emprestimo.findUnique({ where: { id } });

    return registro ? EmprestimoMapper.paraDominio(registro) : null;
  }

  async listarAtivosPorLeitor(leitorId: string): Promise<Emprestimo[]> {
    const registros = await this.contexto.cliente.emprestimo.findMany({
      where: { leitorId, status: StatusEmprestimo.ATIVO },
      orderBy: { dataEmprestimo: 'asc' },
    });

    return registros.map((registro) => EmprestimoMapper.paraDominio(registro));
  }

  async salvar(emprestimo: Emprestimo): Promise<void> {
    const { id, ...dados } = EmprestimoMapper.paraPersistencia(emprestimo);

    await this.contexto.cliente.emprestimo.upsert({
      where: { id },
      create: { id, ...dados },
      update: {
        dataPrevistaDevolucao: dados.dataPrevistaDevolucao,
        dataDevolucao: dados.dataDevolucao,
        status: dados.status,
      },
    });
  }
}
