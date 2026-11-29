-- =====================================================================
-- Stored procedures e view da Clínica Magena (PostgreSQL / PL/pgSQL).
-- Rode DEPOIS de `npx prisma db push`:   npm run db:procedures
-- Pode ser rodado várias vezes (CREATE OR REPLACE).
-- Cada bloco termina com a linha "-- @@" (é assim que o script Node separa os comandos).
--
-- Transação: cada CALL é uma transação única. Se qualquer RAISE EXCEPTION
-- acontecer no meio, o PostgreSQL desfaz tudo (nada fica pela metade).
-- Os textos de erro começam com o código da regra (RN02, RN03...) para a API
-- reconhecer e devolver a mensagem certa ao front.
-- =====================================================================


-- ---------------------------------------------------------------------
-- sp_agendar_consulta(paciente, horário)
-- RF03 + RN02 + RN04: cria a consulta e marca o horário como AGENDADO.
--   p_paciente_id        -> id do paciente (Usuario)
--   p_disponibilidade_id -> id do horário escolhido (Disponibilidade)
-- ---------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_agendar_consulta(p_paciente_id INTEGER, p_disponibilidade_id INTEGER)
LANGUAGE plpgsql
AS $$
DECLARE
  v_status "StatusDisponibilidade";
  v_inicio TIMESTAMP(3);
BEGIN
  -- Trava a linha do horário: duas pessoas não conseguem pegar o mesmo horário ao mesmo tempo
  SELECT d."status", d."dataHoraInicio"
    INTO v_status, v_inicio
    FROM "Disponibilidade" d
   WHERE d."id" = p_disponibilidade_id
     FOR UPDATE;

  IF NOT FOUND OR v_status <> 'LIVRE' THEN
    RAISE EXCEPTION 'RN02: Este horário já foi ocupado ou não está disponível.';
  END IF;

  -- RN04: o paciente não pode ter duas consultas exatamente no mesmo horário
  IF EXISTS (
    SELECT 1
      FROM "Consulta" c
      JOIN "Disponibilidade" d ON d."id" = c."disponibilidadeId"
     WHERE c."pacienteId" = p_paciente_id
       AND c."status" = 'AGENDADA'
       AND d."dataHoraInicio" = v_inicio
  ) THEN
    RAISE EXCEPTION 'RN04: Você já possui outra consulta marcada exatamente neste mesmo horário.';
  END IF;

  INSERT INTO "Consulta" ("pacienteId", "disponibilidadeId", "status")
  VALUES (p_paciente_id, p_disponibilidade_id, 'AGENDADA');

  UPDATE "Disponibilidade"
     SET "status" = 'AGENDADO'
   WHERE "id" = p_disponibilidade_id;
END;
$$;
-- @@


-- ---------------------------------------------------------------------
-- sp_cancelar_consulta(consulta, paciente, exigir 24h)
-- RF04 + RN02 + RN03 + RN05: cancela a consulta e devolve a vaga (LIVRE).
--   p_consulta_id  -> id da consulta
--   p_paciente_id  -> quem está cancelando; NULL quando é a secretária
--   p_exigir_24h   -> TRUE para o paciente (RN03); FALSE para a secretária (RN06)
-- ---------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_cancelar_consulta(p_consulta_id INTEGER, p_paciente_id INTEGER, p_exigir_24h BOOLEAN)
LANGUAGE plpgsql
AS $$
DECLARE
  v_paciente INTEGER;
  v_status   "StatusConsulta";
  v_disp     INTEGER;
  v_inicio   TIMESTAMP(3);
BEGIN
  SELECT c."pacienteId", c."status", c."disponibilidadeId", d."dataHoraInicio"
    INTO v_paciente, v_status, v_disp, v_inicio
    FROM "Consulta" c
    JOIN "Disponibilidade" d ON d."id" = c."disponibilidadeId"
   WHERE c."id" = p_consulta_id
     FOR UPDATE OF c;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'RN00: Consulta não encontrada.';
  END IF;

  -- RN05: o paciente só mexe nas próprias consultas
  IF p_paciente_id IS NOT NULL AND v_paciente <> p_paciente_id THEN
    RAISE EXCEPTION 'RN05: Você não tem permissão para alterar esta consulta.';
  END IF;

  IF v_status <> 'AGENDADA' THEN
    RAISE EXCEPTION 'RN01: Apenas consultas agendadas podem ser canceladas.';
  END IF;

  -- RN03: antecedência mínima de 24 horas (o banco guarda as datas em UTC)
  IF p_exigir_24h AND v_inicio - (NOW() AT TIME ZONE 'UTC') < INTERVAL '24 hours' THEN
    RAISE EXCEPTION 'RN03: O cancelamento exige antecedência mínima de 24 horas.';
  END IF;

  UPDATE "Consulta"        SET "status" = 'CANCELADA' WHERE "id" = p_consulta_id;
  UPDATE "Disponibilidade" SET "status" = 'LIVRE'     WHERE "id" = v_disp;
END;
$$;
-- @@


-- ---------------------------------------------------------------------
-- vw_consultas_detalhadas: junta as 5 tabelas (JOIN) para relatórios.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_consultas_detalhadas AS
SELECT c."id"             AS consulta_id,
       c."status"         AS status_consulta,
       u."nome"           AS paciente,
       u."email"          AS email_paciente,
       m."nome"           AS medico,
       e."nome"           AS especialidade,
       d."dataHoraInicio" AS data_hora_inicio
  FROM "Consulta" c
  JOIN "Usuario"         u ON u."id" = c."pacienteId"
  JOIN "Disponibilidade" d ON d."id" = c."disponibilidadeId"
  JOIN "Medico"          m ON m."id" = d."medicoId"
  JOIN "Especialidade"   e ON e."id" = m."especialidadeId";
-- @@
