import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';
import {
  PrismaTransactionContext,
  TransacaoObrigatoriaError,
} from '../../src/infrastructure/database/prisma-transaction.context.js';
import { PrismaUsuarioRepository } from '../../src/modules/auth/adapters/outbound/persistence/prisma-usuario.repository.js';
import { PerfilUsuario } from '../../src/modules/auth/domain/enums/perfil-usuario.enum.js';
import { PrismaEmprestimoRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-emprestimo.repository.js';
import { PrismaExemplarRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-exemplar.repository.js';
import { PrismaLeitorRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-leitor.repository.js';
import { PrismaReservaRepository } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-reserva.repository.js';
import { PrismaUnitOfWork } from '../../src/modules/emprestimos/adapters/outbound/persistence/prisma-unit-of-work.adapter.js';
import { Emprestimo } from '../../src/modules/emprestimos/domain/entities/emprestimo.entity.js';
import { StatusExemplar } from '../../src/modules/emprestimos/domain/enums/status-exemplar.enum.js';
import { StatusReserva } from '../../src/modules/emprestimos/domain/enums/status-reserva.enum.js';
import { ExemplarIndisponivelError } from '../../src/modules/emprestimos/domain/errors/emprestimos.errors.js';

const urlTeste = process.env['DATABASE_URL_TEST'];

describe.skipIf(!urlTeste)('Persistência com PostgreSQL', () => {
  let prisma: PrismaService;
  let contexto: PrismaTransactionContext;
  let unitOfWork: PrismaUnitOfWork;
  let leitores: PrismaLeitorRepository;
  let emprestimos: PrismaEmprestimoRepository;
  let exemplares: PrismaExemplarRepository;
  let reservas: PrismaReservaRepository;
  let usuarios: PrismaUsuarioRepository;

  let leitorId: string;
  let outroLeitorId: string;
  let obraId: string;
  let exemplarId: string;

  async function criarLeitor(email: string): Promise<string> {
    const usuario = await prisma.usuario.create({
      data: {
        nome: `Leitor ${email}`,
        email,
        senhaHash: 'hash-de-teste',
        perfil: PerfilUsuario.LEITOR,
      },
    });

    const leitor = await prisma.leitor.create({
      data: { usuarioId: usuario.id },
    });

    return leitor.id;
  }

  function novoEmprestimo(dataEmprestimo: Date, leitor = leitorId): Emprestimo {
    const dataPrevistaDevolucao = new Date(dataEmprestimo);
    dataPrevistaDevolucao.setUTCDate(dataPrevistaDevolucao.getUTCDate() + 14);

    return Emprestimo.criar({
      id: randomUUID(),
      leitorId: leitor,
      exemplarId,
      dataEmprestimo,
      dataPrevistaDevolucao,
    });
  }

  beforeAll(async () => {
    prisma = new PrismaService(new ConfigService({ DATABASE_URL: urlTeste }));
    await prisma.$connect();

    contexto = new PrismaTransactionContext(prisma);
    unitOfWork = new PrismaUnitOfWork(contexto);
    leitores = new PrismaLeitorRepository(contexto);
    emprestimos = new PrismaEmprestimoRepository(contexto);
    exemplares = new PrismaExemplarRepository(contexto);
    reservas = new PrismaReservaRepository(contexto);
    usuarios = new PrismaUsuarioRepository(contexto);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.emprestimo.deleteMany();
    await prisma.reserva.deleteMany();
    await prisma.exemplar.deleteMany();
    await prisma.obra.deleteMany();
    await prisma.leitor.deleteMany();
    await prisma.usuario.deleteMany();

    leitorId = await criarLeitor('ana@example.com');
    outroLeitorId = await criarLeitor('bruno@example.com');

    const obra = await prisma.obra.create({
      data: { titulo: 'Dom Casmurro', autor: 'Machado de Assis' },
    });
    obraId = obra.id;

    const exemplar = await prisma.exemplar.create({ data: { obraId } });
    exemplarId = exemplar.id;
  });

  describe('Leitores e usuários', () => {
    it('busca o leitor com nome e e-mail do usuário', async () => {
      const leitor = await leitores.buscarPorId(leitorId);

      expect(leitor?.nome).toBe('Leitor ana@example.com');
      expect(leitor?.email).toBe('ana@example.com');
      expect(leitor?.estaAtivo()).toBe(true);
    });

    it('retorna nulo para leitor inexistente', async () => {
      expect(await leitores.buscarPorId(randomUUID())).toBeNull();
    });

    it('busca o usuário com as credenciais pelo e-mail', async () => {
      const usuario = await usuarios.buscarPorEmail('ana@example.com');

      expect(usuario?.senhaHash).toBe('hash-de-teste');
      expect(usuario?.possuiPerfil(PerfilUsuario.LEITOR)).toBe(true);
      expect(await usuarios.buscarPorId(usuario!.id)).not.toBeNull();
      expect(await usuarios.buscarPorEmail('nao@existe.com')).toBeNull();
    });
  });

  describe('Empréstimos', () => {
    it('salva um empréstimo novo e o recupera igual', async () => {
      const emprestimo = novoEmprestimo(new Date('2026-11-01T10:00:00Z'));

      await emprestimos.salvar(emprestimo);
      const salvo = await emprestimos.buscarPorId(emprestimo.id);

      expect(salvo?.estaAtivo()).toBe(true);
      expect(salvo?.dataPrevistaDevolucao).toEqual(
        emprestimo.dataPrevistaDevolucao,
      );
    });

    it('atualiza a devolução e deixa de listar o empréstimo como ativo', async () => {
      const emprestimo = novoEmprestimo(new Date('2026-11-01T10:00:00Z'));
      await emprestimos.salvar(emprestimo);

      emprestimo.devolver(new Date('2026-11-05T10:00:00Z'));
      await emprestimos.salvar(emprestimo);

      const salvo = await emprestimos.buscarPorId(emprestimo.id);
      expect(salvo?.estaAtivo()).toBe(false);
      expect(salvo?.dataDevolucao).toEqual(new Date('2026-11-05T10:00:00Z'));
      expect(await emprestimos.listarAtivosPorLeitor(leitorId)).toHaveLength(0);
    });

    it('lista apenas os empréstimos ativos do leitor informado', async () => {
      const segundoExemplar = await prisma.exemplar.create({
        data: { obraId },
      });

      await emprestimos.salvar(
        novoEmprestimo(new Date('2026-11-01T10:00:00Z')),
      );
      await emprestimos.salvar(
        Emprestimo.criar({
          id: randomUUID(),
          leitorId: outroLeitorId,
          exemplarId: segundoExemplar.id,
          dataEmprestimo: new Date('2026-11-02T10:00:00Z'),
          dataPrevistaDevolucao: new Date('2026-11-16T10:00:00Z'),
        }),
      );

      const ativos = await emprestimos.listarAtivosPorLeitor(leitorId);

      expect(ativos).toHaveLength(1);
      expect(ativos[0]?.leitorId).toBe(leitorId);
    });
  });

  describe('Exemplares', () => {
    it('recusa o bloqueio fora de uma transação', async () => {
      await expect(
        exemplares.buscarPorIdComBloqueio(exemplarId),
      ).rejects.toThrow(TransacaoObrigatoriaError);
    });

    it('bloqueia, altera e salva o exemplar dentro da transação', async () => {
      await unitOfWork.executar(async () => {
        const exemplar = await exemplares.buscarPorIdComBloqueio(exemplarId);
        exemplar!.emprestar(leitorId);
        await exemplares.salvar(exemplar!);
      });

      const registro = await prisma.exemplar.findUnique({
        where: { id: exemplarId },
      });
      expect(registro?.status).toBe(StatusExemplar.EMPRESTADO);
    });
  });

  describe('Fila de reservas', () => {
    it('lista as reservas ativas da obra em ordem de solicitação', async () => {
      const recente = await prisma.reserva.create({
        data: {
          obraId,
          leitorId,
          dataSolicitacao: new Date('2026-11-03T10:00:00Z'),
        },
      });
      const antiga = await prisma.reserva.create({
        data: {
          obraId,
          leitorId: outroLeitorId,
          dataSolicitacao: new Date('2026-11-01T10:00:00Z'),
        },
      });
      await prisma.reserva.create({
        data: {
          obraId,
          leitorId,
          dataSolicitacao: new Date('2026-10-01T10:00:00Z'),
          status: StatusReserva.ATENDIDA,
        },
      });

      const ativas = await reservas.listarAtivasPorObra(obraId);

      expect(ativas.map((reserva) => reserva.id)).toEqual([
        antiga.id,
        recente.id,
      ]);
    });

    it('salva a mudança de situação da reserva', async () => {
      await prisma.reserva.create({ data: { obraId, leitorId } });
      const [reserva] = await reservas.listarAtivasPorObra(obraId);
      const prazo = new Date('2026-12-01T10:00:00Z');

      reserva!.aguardarRetirada(prazo);
      await reservas.salvar(reserva!);

      const [salva] = await reservas.listarAtivasPorObra(obraId);
      expect(salva?.status).toBe(StatusReserva.AGUARDANDO_RETIRADA);
      expect(salva?.prazoRetirada).toEqual(prazo);
    });
  });

  describe('Transações', () => {
    it('desfaz todas as alterações quando o trabalho falha', async () => {
      const emprestimo = novoEmprestimo(new Date('2026-11-01T10:00:00Z'));

      await expect(
        unitOfWork.executar(async () => {
          const exemplar = await exemplares.buscarPorIdComBloqueio(exemplarId);
          exemplar!.emprestar(leitorId);
          await exemplares.salvar(exemplar!);
          await emprestimos.salvar(emprestimo);

          throw new Error('falha depois de gravar');
        }),
      ).rejects.toThrow('falha depois de gravar');

      expect(await emprestimos.buscarPorId(emprestimo.id)).toBeNull();
      const registro = await prisma.exemplar.findUnique({
        where: { id: exemplarId },
      });
      expect(registro?.status).toBe(StatusExemplar.DISPONIVEL);
    });

    it('empresta o mesmo exemplar a apenas um de dois leitores concorrentes', async () => {
      const emprestarPara = (leitor: string) =>
        unitOfWork.executar(async () => {
          const exemplar = await exemplares.buscarPorIdComBloqueio(exemplarId);
          exemplar!.emprestar(leitor);
          await exemplares.salvar(exemplar!);
          await emprestimos.salvar(
            novoEmprestimo(new Date('2026-11-01T10:00:00Z'), leitor),
          );
        });

      const resultados = await Promise.allSettled([
        emprestarPara(leitorId),
        emprestarPara(outroLeitorId),
      ]);

      const sucessos = resultados.filter(
        (resultado) => resultado.status === 'fulfilled',
      );
      const falhas = resultados.filter(
        (resultado): resultado is PromiseRejectedResult =>
          resultado.status === 'rejected',
      );

      expect(sucessos).toHaveLength(1);
      expect(falhas).toHaveLength(1);
      expect(falhas[0]?.reason).toBeInstanceOf(ExemplarIndisponivelError);
      expect(await prisma.emprestimo.count({ where: { exemplarId } })).toBe(1);
    });
  });
});
