# Passo a passo: do zip até o seu GitHub (projeto novo)

Objetivo: criar um repositório **novo na sua conta** do GitHub com este projeto, sem tocar no repositório do grupo (`segundogeo/trabalho_web`). Comandos para Windows (PowerShell ou terminal do VS Code), Mac e Linux; onde muda, está indicado.

Tempo estimado: 20 a 30 minutos.

---

## Parte 0 — Instalar o que precisa

| Programa | Para quê | Onde baixar |
|---|---|---|
| **Git** | enviar o código ao GitHub | https://git-scm.com/downloads |
| **Node.js 20 LTS ou 22 LTS** | rodar back e front | https://nodejs.org |
| **VS Code** | editor | https://code.visualstudio.com |
| **Docker Desktop** | banco PostgreSQL local | https://www.docker.com/products/docker-desktop |

Depois de instalar, **feche e abra o VS Code**. Confirme no terminal (VS Code: menu *Terminal → Novo Terminal*):

```bash
git --version
node -v
npm -v
docker --version
```

Cada um deve mostrar uma versão. Se aparecer "não é reconhecido como comando", reabra o terminal ou reinstale.

---

## Parte 1 — Configurar o Git (só na primeira vez)

Use o e-mail da sua conta do GitHub:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
```

---

## Parte 2 — Criar o repositório vazio no GitHub

1. Entre em https://github.com e faça login **na sua conta**.
2. Clique no **+** (canto superior direito) → **New repository**.
3. **Repository name:** `magena-clinica` (ou outro nome).
4. Escolha **Private** (só você e quem convidar) ou **Public**.
5. **Não marque** *Add a README*, *.gitignore* nem *license* (o projeto já tem). O repositório precisa nascer **vazio**.
6. Clique em **Create repository**.
7. Na página que abrir, copie o endereço HTTPS, parecido com:
   `https://github.com/SEU_USUARIO/magena-clinica.git`

---

## Parte 3 — Colocar o projeto no seu computador e abrir no VS Code

1. Extraia o `magena-clinica-bd2.zip` (botão direito → *Extrair tudo*). Você terá uma pasta `magena-clinica` com `backend/`, `frontend/`, `docs/`, `docker-compose.yml`, `README.md` e `.gitignore`.
2. Mova a pasta para um lugar fácil, por exemplo `C:\Projetos\magena-clinica`.
3. No VS Code: **Arquivo → Abrir Pasta…** e escolha `magena-clinica`.
4. Abra o terminal: **Terminal → Novo Terminal**. Ele já abre dentro da pasta do projeto. Confira:

```bash
dir        # Windows (PowerShell)
ls -la     # Mac/Linux
```

Você deve ver `backend`, `frontend`, `docs`, `docker-compose.yml`, `README.md`.

> Arquivos que começam com ponto (como `.gitignore`) ficam ocultos no Mac/Linux. No terminal use `ls -a`.

---

## Parte 4 — Enviar para o GitHub

No terminal, dentro da pasta `magena-clinica`:

```bash
git init
git add .
git status
```

**Antes de continuar, confira o `git status`:** NÃO podem aparecer `node_modules`, `.env` nem `dist`. Devem aparecer `backend/`, `frontend/`, `docs/`, `docker-compose.yml`, `README.md`, `.gitignore`. Se aparecer `.env` ou `node_modules`, pare e confira se o arquivo `.gitignore` está na raiz.

```bash
git commit -m "feat: projeto Clinica Magena com stored procedures (BD II)"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/magena-clinica.git
git push -u origin main
```

(Troque `SEU_USUARIO` e o nome do repositório pelo endereço que você copiou.)

Na primeira vez abre uma janela para entrar no GitHub: faça o login pelo navegador. Se o terminal pedir senha, use um **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → marque `repo`), não a senha da conta.

Atualize a página do repositório no GitHub: os arquivos devem aparecer.

---

## Parte 5 — Rodar o projeto

Siga o `README.md` da raiz. Resumo:

```bash
# 1) banco (Docker Desktop precisa estar aberto)
docker compose up -d

# 2) back-end
cd backend
copy .env.example .env         # Mac/Linux: cp .env.example .env
npm install
npm run db:setup
npm run dev

# 3) front-end (outro terminal)
cd frontend
copy .env.example .env
npm install
npm run dev
```

Abra http://localhost:5173. Login da secretária: `secretaria1@clinica.com` / `123456`.

Antes de editar o `backend/.env`, troque o `JWT_SECRET` por um texto longo e aleatório (gere com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

Sem Docker? Use um PostgreSQL instalado ou o banco do Render e ajuste o `DATABASE_URL` no `backend/.env`.

Depois, siga a seção 5 do `docs/BD2-GUIA.md` para testar as procedures.

---

## Parte 6 — Convidar o grupo e trabalhar em equipe

1. No repositório: **Settings → Collaborators → Add people** e informe o usuário de cada pessoa.
2. Cada colega aceita o convite (e-mail) e baixa o projeto:

```bash
git clone https://github.com/SEU_USUARIO/magena-clinica.git
cd magena-clinica
```

3. Rotina para cada alteração:

```bash
git pull                                   # sempre antes de começar
git checkout -b fix/descricao-curta        # uma branch por tarefa
# ... edite ...
git add .
git commit -m "fix: descrição curta"
git push -u origin fix/descricao-curta
# abra o Pull Request no GitHub
```

Se vão mexer pouco e só vocês, dá para commitar direto na `main` (`git add .`, `git commit`, `git push`).

---

## Erros comuns

| Mensagem | O que fazer |
|---|---|
| `'git' não é reconhecido` / `command not found` | feche e reabra o terminal; se persistir, reinstale o Git |
| `remote: Permission denied` ou `403` | está logado na conta errada, ou a conta não é dona/colaboradora do repositório; confira o endereço do `git remote -v` |
| `Authentication failed` | use o login pelo navegador ou um Personal Access Token no lugar da senha |
| `remote origin already exists` | `git remote set-url origin https://github.com/SEU_USUARIO/magena-clinica.git` |
| `failed to push some refs` / `Updates were rejected` | o repositório não nasceu vazio; rode `git pull origin main --allow-unrelated-histories`, resolva e `git push` |
| Apareceu `node_modules` ou `.env` no `git status` | falta o `.gitignore` na raiz; recrie-o e rode `git rm -r --cached node_modules` (e `.env`) antes do commit |
| `Cannot connect to the Docker daemon` | abra o Docker Desktop e espere iniciar |
| `P1001: Can't reach database server` | o banco não está no ar (`docker compose up -d`) ou o `DATABASE_URL` está errado |
| `JWT_SECRET` indefinido / erro ao logar | falta o `JWT_SECRET` no `backend/.env` |
| `port is already allocated` / `EADDRINUSE` | outra coisa usa a porta 5432, 3000 ou 5173; feche-a |

Se travar, copie a mensagem de erro **completa** e me envie.
