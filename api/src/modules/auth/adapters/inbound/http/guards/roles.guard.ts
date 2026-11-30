import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { PerfilUsuario } from '../../../../domain/enums/perfil-usuario.enum.js';

import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { RequisicaoAutenticada } from './jwt-auth.guard.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const perfisPermitidos = this.reflector.getAllAndOverride<PerfilUsuario[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!perfisPermitidos?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequisicaoAutenticada>();

    const usuario = request.usuario;

    if (!usuario) {
      throw new UnauthorizedException('Usuário não autenticado.');
    }

    if (!perfisPermitidos.includes(usuario.perfil)) {
      throw new ForbiddenException('Acesso não autorizado.');
    }

    return true;
  }
}
