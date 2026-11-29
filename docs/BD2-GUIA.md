# Banco de Dados II — Guia do trabalho (Clínica Magena)

Apresentações: **01 e 02/12/2026**. Grupo de até 5 alunos. Sistema: clínica Magena (React + Node/Express + **PostgreSQL via Prisma**).

## 1. O que o professor pede

**Na apresentação**, nesta ordem:
1. Apresentar os **requisitos funcionais**.
2. **Demonstrar** o sistema rodando.
3. Mostrar o código de **conexão** com o banco e o código das **consultas e chamadas de stored procedures**.

**Requisitos de SQL**
- Transações nas funcionalidades com mais de um comando.
- Pelo menos uma consulta com **junção (JOIN)**.
- Pelo menos uma funcionalidade chamando **stored procedure com pelo menos 1 parâmetro**.
- Usar **select, insert, update e delete**.
- Obrigatório: mais de uma tabela.
- Quem usa framework que gera o SQL (nós: Prisma) deve **indicar os comandos do framework** que fazem esse mapeamento.

**Entrega no Classroom:** código da aplicação **e** das estruturas do banco, num arquivo compactado com o **nome de identificação do grupo**.

## 2. Onde cada requisito está no projeto

| Requisito | Onde está | Como mostrar |
|---|---|---|
| Mais de uma tabela | 5 tabelas em `backend/prisma/schema.prisma` (e `backend/sql/01_estrutura.sql`) | abrir o schema |
| **INSERT** | `prisma.usuario.create` (cadastro) e `CALL sp_agendar_consulta` (insere a consulta) | cadastrar paciente / agendar |
| **SELECT** | `findMany`, `findUnique` e as consultas SQL com JOIN | listar agenda |
| **UPDATE** | `sp_cancelar_consulta` (status) e `PATCH /admin/consultas/:id/falta` | cancelar / registrar falta |
| **DELETE** | `DELETE /admin/agenda/:id`, `DELETE /admin/medicos/:id`, `DELETE /admin/funcionarios/:id` | remover horário livre |
| **Transação** | as 2 procedures (cada `CALL` é uma transação) e `prisma.$transaction` em remarcar e em remover médico | mostrar a procedure e um erro desfazendo tudo |
| **JOIN** | `GET /admin/relatorio/consultas-por-medico` (JOIN + LEFT JOIN + GROUP BY), a view `vw_consultas_detalhadas` e as procedures | rodar a rota e mostrar o SQL |
| **Stored procedure com parâmetro** | `sp_agendar_consulta(paciente, horário)` e `sp_cancelar_consulta(consulta, paciente, exigir_24h)` | telas "Agendar" e "Cancelar" |
| Framework: comandos que geram SQL | quadro da seção 3 | slide |
| Conexão com o banco | `backend/prisma/schema.prisma` (bloco `datasource`) e `backend/src/prisma.js` | mostrar os dois |

## 3. Quadro: comando do Prisma → SQL que ele executa

| Operação | Comando no código | SQL equivalente |
|---|---|---|
| Conectar | `new PrismaClient()` (`src/prisma.js`) lendo `DATABASE_URL` do `.env` | conexão PostgreSQL |
| INSERT | `prisma.usuario.create({ data })` | `INSERT INTO "Usuario" (...) VALUES (...)` |
| INSERT em lote | `prisma.disponibilidade.createMany({ data, skipDuplicates: true })` | `INSERT ... ON CONFLICT DO NOTHING` |
| SELECT por chave | `prisma.usuario.findUnique({ where: { email } })` | `SELECT ... WHERE "email" = $1` |
| SELECT com relação | `prisma.consulta.findMany({ include: { disponibilidade: ... } })` | `SELECT` nas tabelas relacionadas (o Prisma monta o JOIN/consultas) |
| UPDATE | `prisma.consulta.update({ where, data })` | `UPDATE "Consulta" SET ... WHERE "id" = $1` |
| DELETE | `prisma.disponibilidade.delete({ where: { id } })` | `DELETE FROM "Disponibilidade" WHERE "id" = $1` |
| Transação | `prisma.$transaction([...])` | `BEGIN; ...; COMMIT;` |
| Stored procedure | `` prisma.$executeRaw`CALL sp_agendar_consulta(...)` `` | `CALL sp_agendar_consulta(...)` |
| SQL próprio | `` prisma.$queryRaw`SELECT ... JOIN ...` `` | o SQL exatamente como escrito |
| Criar tabelas | `npx prisma db push` | `CREATE TABLE ...` (equivale a `backend/sql/01_estrutura.sql`) |

## 4. As stored procedures

Texto completo em `backend/sql/02_procedimentos.sql`.

- `sp_agendar_consulta(p_paciente_id, p_disponibilidade_id)`: trava o horário (`FOR UPDATE`), valida RN02 (horário livre) e RN04 (mesmo paciente, mesmo horário), insere em `Consulta` e muda `Disponibilidade` para AGENDADO.
- `sp_cancelar_consulta(p_consulta_id, p_paciente_id, p_exigir_24h)`: valida o dono (RN05), o status, as 24h (RN03), muda a consulta para CANCELADA e o horário para LIVRE. A secretária chama com `NULL` e `FALSE`.
- Se qualquer validação falha (`RAISE EXCEPTION`), o PostgreSQL desfaz tudo: não fica consulta sem horário marcado nem o contrário.
- Os `::int` nos `CALL` garantem o tipo certo, pois o Prisma pode enviar números como `bigint`.
- Os erros chegam à API no formato `RNxx: mensagem`; `src/utils/erroProcedure.js` converte cada um no status HTTP certo (RN00 → 404, RN05 → 403, demais → 400).

Como o enunciado fala em Transact-SQL (SQL Server) e usamos PostgreSQL, a linguagem é **PL/pgSQL**, o equivalente. Vale avisar o professor.

## 5. Preparar tudo antes da apresentação

1. Rode o projeto (README da raiz): `docker compose up -d`, depois `npm run db:setup` no `backend/`.
   Deve aparecer `3 objetos criados/atualizados (2 procedures + 1 view).`
2. **Teste das procedures direto no banco** (não deixa dados):
   - Bash/Mac/Linux/Git Bash: `cat backend/sql/03_testes.sql | docker compose exec -T db psql -U magena -d magena`
   - PowerShell: `Get-Content backend/sql/03_testes.sql | docker compose exec -T db psql -U magena -d magena`
   Devem aparecer 11 linhas terminando em `OK` e, no final, o aviso `TESTES FINALIZADOS` (proposital).
3. **Teste pela API/site** (Thunder Client, Postman ou o próprio site):

| # | Ação | Esperado |
|---|---|---|
| 1 | Login da secretária e `POST /admin/agenda/gerar-dia` para um dia útil futuro (ou use a agenda do seed) | horários criados |
| 2 | Cadastrar e logar paciente, `GET /agenda?especialidadeId=1` | lista de horários LIVRES |
| 3 | `POST /consultas` com um `disponibilidadeId` | **201**; horário passa a AGENDADO |
| 4 | Repetir o mesmo `POST /consultas` | **400** "Este horário já foi ocupado..." |
| 5 | `PATCH /consultas/:id/cancelar` de consulta com mais de 24h | **200**; horário volta a LIVRE |
| 6 | Cancelar consulta com menos de 24h | **400** "O cancelamento exige antecedência mínima de 24 horas." |
| 7 | Cancelar consulta de outro paciente | **403** |
| 8 | Secretária: `GET /admin/relatorio/consultas-por-medico` | uma linha por médico com totais |
| 9 | Secretária: `DELETE /admin/agenda/:id` de horário LIVRE sem histórico | **200** |
| 10 | Secretária: `DELETE /admin/agenda/:id` de horário que já teve consulta | **400** "tem histórico..." |

**Atenção:** o SQL das procedures, o JOIN e o teste `03_testes.sql` foram executados em um PostgreSQL de verdade. A chamada **pelo Prisma** (itens 3 a 7 acima) não pôde ser executada onde o projeto foi preparado, então estes testes são os que precisam ser feitos por vocês. Se algum falhar, mande a mensagem de erro completa.

## 6. Roteiro da apresentação (sugestão)

1. **Requisitos funcionais** (1–2 min): RF01 a RF07 do documento do grupo.
2. **Demonstração** (3–4 min): cadastro → agendar (procedure) → tentar agendar o mesmo horário (erro RN02) → cancelar → visão da secretária (consultas, disponibilidade, relatório).
3. **Código do banco** (3–4 min), abrindo estes arquivos:
   - `prisma/schema.prisma` e `src/prisma.js` → **conexão** (`DATABASE_URL`).
   - `sql/02_procedimentos.sql` → `sp_agendar_consulta`.
   - `src/routes/pacienteRoutes.js` → o `CALL` (`$executeRaw`).
   - `src/routes/adminRoutes.js` → a consulta com **JOIN** (`$queryRaw`).
   - o quadro da seção 3 → mapeamento do Prisma.
4. Se pedirem "mostre uma transação": rode o `03_testes.sql` ou repita o agendamento do mesmo horário e mostre que nada fica gravado pela metade.

## 7. Como entregar no Classroom

1. Descubra a **identificação do grupo** (peça ao professor se não souber).
2. Monte uma pasta com o nome do grupo contendo `backend/`, `frontend/`, `docs/`, `docker-compose.yml` e o `README.md`.
3. **Não inclua** `node_modules`, `.env` nem `dist`.
4. As estruturas do banco já estão em `backend/prisma/schema.prisma`, `backend/prisma/seed.js` e `backend/sql/*.sql`.
5. Compacte em `.zip` com o nome do grupo e envie.

## 8. O que mudou em relação ao repositório original do grupo

| Mudança | Onde |
|---|---|
| Removida a pasta duplicada `backend/clinica-medica-backend/` | — |
| Agendar e cancelar (paciente) e cancelar (secretária) agora chamam as stored procedures | `routes/pacienteRoutes.js`, `routes/adminRoutes.js` |
| Rotas que o front já chamava e não existiam: `GET /admin/funcionarios`, `DELETE /admin/funcionarios/:id`, `DELETE /admin/medicos/:id` | `routes/adminRoutes.js` |
| Novas rotas com JOIN: `GET /admin/relatorio/consultas-por-medico` e `GET /admin/consultas-detalhadas` | `routes/adminRoutes.js` |
| `DELETE /admin/agenda/:id` devolve 400 (e não 500) quando o horário já teve consulta | `routes/adminRoutes.js` |
| Scripts SQL, script `aplicar-procedures.js`, `erroProcedure.js` | `backend/sql/`, `backend/prisma/`, `backend/src/utils/` |
| Scripts `db:push`, `db:procedures`, `db:seed`, `db:setup` | `backend/package.json` |
| `.env.example` do back, `docker-compose.yml` (PostgreSQL local), README | raiz e `backend/` |
| O front passou a apontar para `http://localhost:3000` por padrão (e não para o Render) | `frontend/.env.example`, `src/services/api.js` |
