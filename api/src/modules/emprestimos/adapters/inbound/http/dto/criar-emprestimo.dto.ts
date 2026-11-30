import { IsUUID } from 'class-validator';

export class CriarEmprestimoDto {
  @IsUUID()
  leitorId!: string;

  @IsUUID()
  exemplarId!: string;
}
