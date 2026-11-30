import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PerfilUsuario } from '../../../../domain/enums/perfil-usuario.enum.js';
import type { TokenPayload } from '../../../../application/ports/token.port.js';

export interface UsuarioAutenticado {
  id: string;
  perfil: PerfilUsuario;
}

export interface RequisicaoAutenticada {
  headers: {
    authorization?: string;
  };
  usuario?: UsuarioAutenticado;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequisicaoAutenticada>();

    const authorization = request.headers.authorization;
    const [tipo, token] = authorization?.split(' ') ?? [];

    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token não informado.');
    }

    let payload: TokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    if (
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      !Object.values(PerfilUsuario).includes(payload.perfil)
    ) {
      throw new UnauthorizedException('Token inválido.');
    }

    request.usuario = {
      id: payload.sub,
      perfil: payload.perfil,
    };

    return true;
  }
}
