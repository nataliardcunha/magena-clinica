# Clínica Magena — agendamento de consultas

Sistema web de agendamento de uma clínica médica (3 especialidades, 3 médicos, secretárias com login). Usado nas disciplinas **Engenharia Web** e **Banco de Dados II** (UFVJM, 2026/2).

Grupo: Geovane, Maria Mikaelly, Natalia e Quézia.

| Parte | Tecnologias | Pasta |
|---|---|---|
| Front-end | React 18, Vite, React Router | `frontend/` |
| Back-end | Node.js, Express 5, Prisma 6, JWT, bcryptjs | `backend/` |
| Banco | PostgreSQL 16 (stored procedures e view em `backend/sql/`) | `docker-compose.yml` |

## Como rodar (local)

Pré-requisitos: **Node.js 20+**, **Git** e **Docker Desktop** (ou um PostgreSQL instalado / do Render).

```bash
# 1) Banco
docker compose up -d

# 2) Back-end  (http://localhost:3000)
cd backend
cp .env.example .env          # Windows: copy .env.example .env   (troque o JWT_SECRET)
npm install
npm run db:setup              # cria tabelas, procedures, view e dados iniciais
npm run dev

# 3) Front-end (http://localhost:5173) — em outro terminal
cd frontend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run dev
```

**Contas de teste:** secretárias `secretaria1@clinica.com` e `secretaria2@clinica.com` (senha `123456`). O paciente é criado pela tela de cadastro.

## Banco de Dados II

Tudo o que o trabalho exige (procedures, JOIN, transações, DELETE, mapeamento do Prisma, roteiro da apresentação) está em **[`docs/BD2-GUIA.md`](docs/BD2-GUIA.md)**. Os scripts SQL estão em `backend/sql/`:

| Arquivo | Para quê |
|---|---|
| `01_estrutura.sql` | estrutura das tabelas em SQL puro (equivale ao `prisma db push`) |
| `02_procedimentos.sql` | stored procedures `sp_agendar_consulta` e `sp_cancelar_consulta` + view `vw_consultas_detalhadas` |
| `03_testes.sql` | teste automático das procedures (não deixa dados no banco) |

## Subir para o seu GitHub

Veja **[`docs/PASSO-A-PASSO-GIT.md`](docs/PASSO-A-PASSO-GIT.md)**.
