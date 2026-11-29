-- =====================================================================
-- Estrutura do banco (PostgreSQL) da Clínica Magena.
-- É o que o Prisma cria com `npx prisma db push` a partir de prisma/schema.prisma.
-- Este arquivo existe para documentar/entregar a estrutura em SQL puro.
-- NÃO precisa ser executado se você já rodou `npx prisma db push`.
-- =====================================================================

CREATE TYPE "TipoUsuario"           AS ENUM ('PACIENTE', 'ADMIN');
CREATE TYPE "StatusDisponibilidade" AS ENUM ('LIVRE', 'AGENDADO', 'BLOQUEADO');
CREATE TYPE "StatusConsulta"        AS ENUM ('AGENDADA', 'CANCELADA', 'FALTOU');

CREATE TABLE "Usuario" (
  "id"        SERIAL          PRIMARY KEY,
  "nome"      TEXT            NOT NULL,
  "email"     TEXT            NOT NULL UNIQUE,
  "senhaHash" TEXT            NOT NULL,
  "telefone"  TEXT,
  "tipo"      "TipoUsuario"   NOT NULL DEFAULT 'PACIENTE',
  "criadoEm"  TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Especialidade" (
  "id"   SERIAL PRIMARY KEY,
  "nome" TEXT   NOT NULL UNIQUE
);

CREATE TABLE "Medico" (
  "id"              SERIAL  PRIMARY KEY,
  "nome"            TEXT    NOT NULL,
  "crm"             TEXT    NOT NULL UNIQUE,
  "especialidadeId" INTEGER NOT NULL REFERENCES "Especialidade"("id") ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE "Disponibilidade" (
  "id"             SERIAL                  PRIMARY KEY,
  "medicoId"       INTEGER                 NOT NULL REFERENCES "Medico"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
  "dataHoraInicio" TIMESTAMP(3)            NOT NULL,
  "duracaoMinutos" INTEGER                 NOT NULL DEFAULT 50,
  "status"         "StatusDisponibilidade" NOT NULL DEFAULT 'LIVRE'
);
-- Impede dois horários iguais para o mesmo médico (RN02)
CREATE UNIQUE INDEX "Disponibilidade_medicoId_dataHoraInicio_key" ON "Disponibilidade"("medicoId", "dataHoraInicio");

CREATE TABLE "Consulta" (
  "id"                SERIAL           PRIMARY KEY,
  "pacienteId"        INTEGER          NOT NULL REFERENCES "Usuario"("id")         ON UPDATE CASCADE ON DELETE RESTRICT,
  "disponibilidadeId" INTEGER          NOT NULL REFERENCES "Disponibilidade"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
  "status"            "StatusConsulta" NOT NULL DEFAULT 'AGENDADA',
  "criadoEm"          TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
