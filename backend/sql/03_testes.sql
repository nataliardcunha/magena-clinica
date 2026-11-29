-- =====================================================================
-- Teste automático das stored procedures (roda no psql, pgAdmin, DBeaver ou Render).
-- Não deixa NENHUM dado no banco: tudo é desfeito no final (o aviso
-- "TESTES FINALIZADOS ... dados revertidos" é proposital).
-- Rode DEPOIS de 02_procedimentos.sql.  Cada linha mostra OK ou FALHOU.
-- =====================================================================
DO $$
DECLARE
  v_ana INTEGER; v_bia INTEGER; v_med1 INTEGER; v_med2 INTEGER; v_esp INTEGER;
  v_longe1 INTEGER; v_perto INTEGER; v_longe2 INTEGER; v_consulta INTEGER; v_consulta2 INTEGER;
  v_msg TEXT; v_status TEXT; v_total INTEGER;
  v_agora TIMESTAMP(3) := (NOW() AT TIME ZONE 'UTC');
BEGIN
  INSERT INTO "Usuario"("nome","email","senhaHash","tipo") VALUES ('Teste Ana','teste.ana@x','x','PACIENTE') RETURNING "id" INTO v_ana;
  INSERT INTO "Usuario"("nome","email","senhaHash","tipo") VALUES ('Teste Bia','teste.bia@x','x','PACIENTE') RETURNING "id" INTO v_bia;
  INSERT INTO "Especialidade"("nome") VALUES ('Teste Especialidade') RETURNING "id" INTO v_esp;
  INSERT INTO "Medico"("nome","crm","especialidadeId") VALUES ('Dr Teste 1','CRM-T1',v_esp) RETURNING "id" INTO v_med1;
  INSERT INTO "Medico"("nome","crm","especialidadeId") VALUES ('Dr Teste 2','CRM-T2',v_esp) RETURNING "id" INTO v_med2;
  INSERT INTO "Disponibilidade"("medicoId","dataHoraInicio") VALUES (v_med1, v_agora + INTERVAL '5 days')  RETURNING "id" INTO v_longe1;
  INSERT INTO "Disponibilidade"("medicoId","dataHoraInicio") VALUES (v_med1, v_agora + INTERVAL '6 hours') RETURNING "id" INTO v_perto;
  INSERT INTO "Disponibilidade"("medicoId","dataHoraInicio") VALUES (v_med2, v_agora + INTERVAL '5 days')  RETURNING "id" INTO v_longe2; -- mesmo horário de v_longe1

  -- 1) agendar com sucesso
  CALL sp_agendar_consulta(v_ana, v_longe1);
  SELECT "status"::TEXT INTO v_status FROM "Disponibilidade" WHERE "id" = v_longe1;
  SELECT COUNT(*) INTO v_total FROM "Consulta" WHERE "pacienteId" = v_ana AND "disponibilidadeId" = v_longe1;
  RAISE NOTICE '1  agendar cria a consulta e marca AGENDADO: %', CASE WHEN v_status = 'AGENDADO' AND v_total = 1 THEN 'OK' ELSE 'FALHOU' END;

  -- 2) RN02: horário já ocupado
  BEGIN CALL sp_agendar_consulta(v_bia, v_longe1); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  RAISE NOTICE '2  RN02 horário ocupado: %', CASE WHEN v_msg LIKE 'RN02%' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;

  -- 3) RN04: mesmo paciente, mesmo horário, outro médico + nada gravado pela metade (transação)
  BEGIN CALL sp_agendar_consulta(v_ana, v_longe2); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  SELECT "status"::TEXT INTO v_status FROM "Disponibilidade" WHERE "id" = v_longe2;
  RAISE NOTICE '3  RN04 conflito do paciente (horário segue LIVRE): %', CASE WHEN v_msg LIKE 'RN04%' AND v_status = 'LIVRE' THEN 'OK' ELSE 'FALHOU ('||v_msg||' / '||v_status||')' END;

  -- 4) horário inexistente
  BEGIN CALL sp_agendar_consulta(v_ana, -1); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  RAISE NOTICE '4  horário inexistente: %', CASE WHEN v_msg LIKE 'RN02%' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;

  -- 5) RN03: paciente não cancela com menos de 24h
  CALL sp_agendar_consulta(v_bia, v_perto);
  SELECT "id" INTO v_consulta2 FROM "Consulta" WHERE "disponibilidadeId" = v_perto;
  BEGIN CALL sp_cancelar_consulta(v_consulta2, v_bia, TRUE); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  SELECT "status"::TEXT INTO v_status FROM "Consulta" WHERE "id" = v_consulta2;
  RAISE NOTICE '5  RN03 menos de 24h (consulta segue AGENDADA): %', CASE WHEN v_msg LIKE 'RN03%' AND v_status = 'AGENDADA' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;

  -- 6) secretária cancela sem trava de 24h (RN06) e a vaga volta a LIVRE
  CALL sp_cancelar_consulta(v_consulta2, NULL, FALSE);
  SELECT "status"::TEXT INTO v_status FROM "Disponibilidade" WHERE "id" = v_perto;
  RAISE NOTICE '6  secretária cancela e libera a vaga: %', CASE WHEN v_status = 'LIVRE' THEN 'OK' ELSE 'FALHOU' END;

  -- 7) RN05: paciente não cancela consulta de outro
  SELECT "id" INTO v_consulta FROM "Consulta" WHERE "disponibilidadeId" = v_longe1;
  BEGIN CALL sp_cancelar_consulta(v_consulta, v_bia, TRUE); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  RAISE NOTICE '7  RN05 consulta de outro paciente: %', CASE WHEN v_msg LIKE 'RN05%' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;

  -- 8) dono cancela (mais de 24h) e a vaga volta a LIVRE
  CALL sp_cancelar_consulta(v_consulta, v_ana, TRUE);
  SELECT "status"::TEXT INTO v_status FROM "Disponibilidade" WHERE "id" = v_longe1;
  RAISE NOTICE '8  paciente cancela com +24h e libera a vaga: %', CASE WHEN v_status = 'LIVRE' THEN 'OK' ELSE 'FALHOU' END;

  -- 9) cancelar de novo => RN01 ; consulta inexistente => RN00
  BEGIN CALL sp_cancelar_consulta(v_consulta, v_ana, TRUE); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  RAISE NOTICE '9  RN01 já cancelada: %', CASE WHEN v_msg LIKE 'RN01%' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;
  BEGIN CALL sp_cancelar_consulta(-1, v_ana, TRUE); v_msg := 'sem erro';
  EXCEPTION WHEN OTHERS THEN v_msg := SQLERRM; END;
  RAISE NOTICE '10 RN00 consulta inexistente: %', CASE WHEN v_msg LIKE 'RN00%' THEN 'OK' ELSE 'FALHOU ('||v_msg||')' END;

  -- 11) a view com JOIN enxerga as consultas de teste
  SELECT COUNT(*) INTO v_total FROM vw_consultas_detalhadas WHERE "paciente" LIKE 'Teste %';
  RAISE NOTICE '11 view vw_consultas_detalhadas (JOIN): %', CASE WHEN v_total = 2 THEN 'OK' ELSE 'FALHOU ('||v_total||')' END;

  RAISE EXCEPTION 'TESTES FINALIZADOS - dados de teste revertidos (isto não é um erro).';
END;
$$;
