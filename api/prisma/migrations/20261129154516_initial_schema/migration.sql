-- CreateEnum
CREATE TYPE "PerfilUsuario" AS ENUM ('LEITOR', 'BIBLIOTECARIO');

-- CreateEnum
CREATE TYPE "SituacaoLeitor" AS ENUM ('ATIVO', 'SUSPENSO', 'INATIVO');

-- CreateEnum
CREATE TYPE "StatusEmprestimo" AS ENUM ('ATIVO', 'DEVOLVIDO');

-- CreateEnum
CREATE TYPE "StatusExemplar" AS ENUM ('DISPONIVEL', 'EMPRESTADO', 'RESERVADO', 'INDISPONIVEL');

-- CreateEnum
CREATE TYPE "StatusReserva" AS ENUM ('PENDENTE', 'AGUARDANDO_RETIRADA', 'ATENDIDA', 'CANCELADA', 'EXPIRADA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "PerfilUsuario" NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leitores" (
    "id" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,
    "situacao" "SituacaoLeitor" NOT NULL DEFAULT 'ATIVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "leitores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "obras" (
    "id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "autor" TEXT NOT NULL,
    "excluidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "obras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exemplares" (
    "id" UUID NOT NULL,
    "obraId" UUID NOT NULL,
    "status" "StatusExemplar" NOT NULL DEFAULT 'DISPONIVEL',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "exemplares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emprestimos" (
    "id" UUID NOT NULL,
    "leitorId" UUID NOT NULL,
    "exemplarId" UUID NOT NULL,
    "dataEmprestimo" TIMESTAMP(3) NOT NULL,
    "dataPrevistaDevolucao" TIMESTAMP(3) NOT NULL,
    "dataDevolucao" TIMESTAMP(3),
    "status" "StatusEmprestimo" NOT NULL DEFAULT 'ATIVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "emprestimos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservas" (
    "id" UUID NOT NULL,
    "obraId" UUID NOT NULL,
    "leitorId" UUID NOT NULL,
    "dataSolicitacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "prazoRetirada" TIMESTAMP(3),
    "status" "StatusReserva" NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reservas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios" ("email");

-- CreateIndex
CREATE UNIQUE INDEX "leitores_usuarioId_key" ON "leitores" ("usuarioId");

-- CreateIndex
CREATE INDEX "exemplares_obraId_status_idx" ON "exemplares" ("obraId", "status");

-- CreateIndex
CREATE INDEX "emprestimos_leitorId_status_idx" ON "emprestimos" ("leitorId", "status");

-- CreateIndex
CREATE INDEX "emprestimos_exemplarId_status_idx" ON "emprestimos" ("exemplarId", "status");

-- CreateIndex
CREATE INDEX "emprestimos_status_dataPrevistaDevolucao_idx" ON "emprestimos" (
    "status",
    "dataPrevistaDevolucao"
);

-- CreateIndex
CREATE INDEX "reservas_obraId_status_dataSolicitacao_id_idx" ON "reservas" (
    "obraId",
    "status",
    "dataSolicitacao",
    "id"
);

-- CreateIndex
CREATE INDEX "reservas_leitorId_status_idx" ON "reservas" ("leitorId", "status");

-- AddForeignKey
ALTER TABLE "leitores"
ADD CONSTRAINT "leitores_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exemplares"
ADD CONSTRAINT "exemplares_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "obras" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emprestimos"
ADD CONSTRAINT "emprestimos_leitorId_fkey" FOREIGN KEY ("leitorId") REFERENCES "leitores" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emprestimos"
ADD CONSTRAINT "emprestimos_exemplarId_fkey" FOREIGN KEY ("exemplarId") REFERENCES "exemplares" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas"
ADD CONSTRAINT "reservas_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "obras" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas"
ADD CONSTRAINT "reservas_leitorId_fkey" FOREIGN KEY ("leitorId") REFERENCES "leitores" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ensure only one active loan per physical copy
CREATE UNIQUE INDEX "emprestimos_exemplar_ativo_unique" ON "emprestimos" ("exemplarId")
WHERE
    "status" = 'ATIVO';

-- Ensure consistency between loan status and return date
ALTER TABLE "emprestimos"
ADD CONSTRAINT "emprestimos_status_devolucao_check" CHECK (
    (
        "status" = 'ATIVO'
        AND "dataDevolucao" IS NULL
    )
    OR (
        "status" = 'DEVOLVIDO'
        AND "dataDevolucao" IS NOT NULL
    )
);

-- Ensure the expected return date is not before the loan date
ALTER TABLE "emprestimos"
ADD CONSTRAINT "emprestimos_prazo_devolucao_check" CHECK (
    "dataPrevistaDevolucao" >= "dataEmprestimo"
);

-- Ensure the actual return date is not before the loan date
ALTER TABLE "emprestimos"
ADD CONSTRAINT "emprestimos_data_devolucao_check" CHECK (
    "dataDevolucao" IS NULL
    OR "dataDevolucao" >= "dataEmprestimo"
);