# Magena Saúde: front-end (React)

Site da clínica feito em **React + Vite**, conversando com a API do back (Node/Express/Prisma/PostgreSQL), local ou no Render.

## Como rodar
```bash
npm install
cp .env.example .env     # no Windows: copy .env.example .env
npm run dev              # abre em http://localhost:5173
```
- `VITE_USE_MOCK=true` no `.env` roda o site **sem o back** (dados de mentira).
- `VITE_USE_MOCK=false` usa a API de verdade (`VITE_API_URL`).
- No Render grátis o servidor dorme: o primeiro acesso pode demorar cerca de 1 minuto.

## Contas de teste (depois de rodar `npm run db:setup` no back)
Secretárias: `secretaria1@clinica.com` ou `secretaria2@clinica.com`, senha `123456`.
Paciente: crie pela tela de cadastro (no modo mock existe `paciente@email.com` / `123456`).

## Onde está cada coisa
Veja o documento "Guia do front" do grupo. Resumo: telas em `src/pages`, peças reutilizáveis em `src/components`,
conversa com o back em `src/services/api.js`, imagens em `src/config/images.js`, dados da clínica em `src/config/clinic.js`.

## Publicar (Render, site estático)
Build: `npm run build` · Pasta de saída: `dist` · Variável: `VITE_API_URL`. Adicione uma regra de reescrita `/*` -> `/index.html`.
