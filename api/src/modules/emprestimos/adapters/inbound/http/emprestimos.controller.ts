import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseFilters,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';

import { Roles } from '../../../../auth/adapters/inbound/http/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../../auth/adapters/inbound/http/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../../auth/adapters/inbound/http/guards/roles.guard.js';
import { PerfilUsuario } from '../../../../auth/domain/enums/perfil-usuario.enum.js';
import { RealizarEmprestimoUseCase } from '../../../application/use-cases/realizar-emprestimo.use-case.js';
import { RegistrarDevolucaoUseCase } from '../../../application/use-cases/registrar-devolucao.use-case.js';
import { CriarEmprestimoDto } from './dto/criar-emprestimo.dto.js';
import { DevolucaoResponseDto } from './dto/devolucao-response.dto.js';
import { EmprestimoResponseDto } from './dto/emprestimo-response.dto.js';
import { EmprestimosDomainErrorFilter } from './filters/emprestimos-domain-error.filter.js';

@Controller('emprestimos')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseFilters(EmprestimosDomainErrorFilter)
export class EmprestimosController {
  constructor(
    private readonly realizarEmprestimo: RealizarEmprestimoUseCase,
    private readonly registrarDevolucao: RegistrarDevolucaoUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(PerfilUsuario.BIBLIOTECARIO)
  async realizar(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: CriarEmprestimoDto,
  ): Promise<EmprestimoResponseDto> {
    const saida = await this.realizarEmprestimo.executar({
      leitorId: dto.leitorId,
      exemplarId: dto.exemplarId,
    });

    return EmprestimoResponseDto.deSaida(saida);
  }

  @Patch(':id/devolucao')
  @Roles(PerfilUsuario.BIBLIOTECARIO)
  async devolver(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<DevolucaoResponseDto> {
    return DevolucaoResponseDto.deSaida(
      await this.registrarDevolucao.executar(id),
    );
  }
}
