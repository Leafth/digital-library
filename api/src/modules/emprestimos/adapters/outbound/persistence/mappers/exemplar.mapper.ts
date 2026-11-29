import { Exemplar as ExemplarRegistro } from '../../../../../../generated/prisma/client.js';
import { Exemplar } from '../../../../domain/entities/exemplar.entity.js';
import { StatusExemplar } from '../../../../domain/enums/status-exemplar.enum.js';

export type ExemplarPersistencia = Pick<
  ExemplarRegistro,
  'id' | 'obraId' | 'status'
>;

export class ExemplarMapper {
  static paraDominio(registro: ExemplarPersistencia): Exemplar {
    return new Exemplar({
      id: registro.id,
      obraId: registro.obraId,
      status: StatusExemplar[registro.status],
    });
  }

  static paraPersistencia(exemplar: Exemplar): ExemplarPersistencia {
    return {
      id: exemplar.id,
      obraId: exemplar.obraId,
      status: exemplar.status,
    };
  }
}
