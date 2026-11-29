require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const senhaPadrao = await bcrypt.hash('123456', 10);

  // 1. Criar as 2 secretárias (ADMIN)
  await prisma.usuario.upsert({
    where: { email: 'secretaria1@clinica.com' },
    update: {},
    create: {
      nome: 'Ana Paula (Secretária)',
      email: 'secretaria1@clinica.com',
      senhaHash: senhaPadrao,
      telefone: '(38) 99999-0001',
      tipo: 'ADMIN',
    },
  });

  await prisma.usuario.upsert({
    where: { email: 'secretaria2@clinica.com' },
    update: {},
    create: {
      nome: 'Beatriz Souza (Secretária)',
      email: 'secretaria2@clinica.com',
      senhaHash: senhaPadrao,
      telefone: '(38) 99999-0002',
      tipo: 'ADMIN',
    },
  });

  // 2. Criar as 3 especialidades
  const cardiologia = await prisma.especialidade.upsert({
    where: { nome: 'Cardiologia' },
    update: {},
    create: { nome: 'Cardiologia' },
  });

  const dermatologia = await prisma.especialidade.upsert({
    where: { nome: 'Dermatologia' },
    update: {},
    create: { nome: 'Dermatologia' },
  });

  const pediatria = await prisma.especialidade.upsert({
    where: { nome: 'Pediatria' },
    update: {},
    create: { nome: 'Pediatria' },
  });

  // 3. Criar os 3 médicos (1 por especialidade)
  const medicos = await Promise.all([
    prisma.medico.upsert({
      where: { crm: 'CRM-MG 1001' },
      update: {},
      create: { nome: 'Dr. Carlos Mendes', crm: 'CRM-MG 1001', especialidadeId: cardiologia.id },
    }),
    prisma.medico.upsert({
      where: { crm: 'CRM-MG 1002' },
      update: {},
      create: { nome: 'Dra. Mariana Lima', crm: 'CRM-MG 1002', especialidadeId: dermatologia.id },
    }),
    prisma.medico.upsert({
      where: { crm: 'CRM-MG 1003' },
      update: {},
      create: { nome: 'Dr. Roberto Alves', crm: 'CRM-MG 1003', especialidadeId: pediatria.id },
    }),
  ]);

  // 4. Gerar horários de 50 min (08:00 às 18:00) para os próximos 5 dias úteis
  const slots = [];
  let dataAtual = new Date();
  let diasUteisGerados = 0;

  while (diasUteisGerados < 5) {
    dataAtual.setDate(dataAtual.getDate() + 1);
    const diaSemana = dataAtual.getDay();

    if (diaSemana !== 0 && diaSemana !== 6) {
      const ano = dataAtual.getFullYear();
      const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
      const dia = String(dataAtual.getDate()).padStart(2, '0');
      const dataFormatada = `${ano}-${mes}-${dia}`;

      for (const medico of medicos) {
        for (let minutos = 8 * 60; minutos + 50 <= 18 * 60; minutos += 50) {
          const hora = String(Math.floor(minutos / 60)).padStart(2, '0');
          const min = String(minutos % 60).padStart(2, '0');
          slots.push({
            medicoId: medico.id,
            dataHoraInicio: new Date(`${dataFormatada}T${hora}:${min}:00-03:00`),
            duracaoMinutos: 50,
            status: 'LIVRE',
          });
        }
      }
      diasUteisGerados++;
    }
  }

  await prisma.disponibilidade.createMany({
    data: slots,
    skipDuplicates: true,
  });

  console.log('Dados iniciais cadastrados com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });