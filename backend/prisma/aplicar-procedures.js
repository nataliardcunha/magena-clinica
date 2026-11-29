// Cria/atualiza as stored procedures e a view no banco.  Uso:  npm run db:procedures
// (rode depois de `npx prisma db push`; pode rodar várias vezes)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const prisma = require('../src/prisma');

async function main() {
  const arquivo = path.join(__dirname, '..', 'sql', '02_procedimentos.sql');
  const blocos = fs.readFileSync(arquivo, 'utf8')
    .split(/^-- @@\s*$/m)          // cada comando termina com a linha "-- @@"
    .map((b) => b.trim())
    .filter((b) => /\bCREATE\b/i.test(b));

  for (const bloco of blocos) {
    await prisma.$executeRawUnsafe(bloco);
  }
  console.log(`${blocos.length} objetos criados/atualizados (2 procedures + 1 view).`);
}

main()
  .catch((e) => { console.error('Falha ao aplicar as procedures:', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
