const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const { autenticarToken, apenasAdmin } = require('../middlewares/auth');
const { tratarErroProcedure } = require('../utils/erroProcedure');

const router = express.Router();

// Todas as rotas abaixo exigem login e perfil ADMIN (RN05)
router.use(autenticarToken, apenasAdmin);

// ==========================================
// RF05: Cadastrar Especialidades, Médicos e Funcionários
// ==========================================

router.post('/especialidades', async (req, res) => {
  try {
    const { nome } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome da especialidade é obrigatório.' });

    const especialidade = await prisma.especialidade.create({ data: { nome } });
    res.status(201).json(especialidade);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao cadastrar especialidade (talvez já exista).', detalhe: error.message });
  }
});

router.post('/medicos', async (req, res) => {
  try {
    const { nome, crm, especialidadeId } = req.body;
    if (!nome || !crm || !especialidadeId) {
      return res.status(400).json({ erro: 'Nome, CRM e especialidadeId são obrigatórios.' });
    }

    const medico = await prisma.medico.create({
      data: { nome, crm, especialidadeId: Number(especialidadeId) },
      include: { especialidade: true },
    });
    res.status(201).json(medico);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao cadastrar médico.', detalhe: error.message });
  }
});

router.post('/funcionarios', async (req, res) => {
  try {
    const { nome, email, senha, telefone } = req.body;
    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const funcionario = await prisma.usuario.create({
      data: { nome, email, senhaHash, telefone, tipo: 'ADMIN' },
      select: { id: true, nome: true, email: true, tipo: true },
    });
    res.status(201).json(funcionario);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao cadastrar funcionário.', detalhe: error.message });
  }
});

// ==========================================
// RF06 + RN01: Gerenciar Agenda (Slots de 50 min, Seg a Sex, 8h às 18h)
// ==========================================

router.post('/agenda/gerar-dia', async (req, res) => {
  try {
    const { medicoId, data } = req.body; // Ex: { "medicoId": 1, "data": "2026-11-23" }
    if (!medicoId || !data) {
      return res.status(400).json({ erro: 'Informe medicoId e data (AAAA-MM-DD).' });
    }

    // Valida dia da semana (0 = Domingo, 6 = Sábado) no fuso de Brasília (-03:00)
    const dataReferencia = new Date(`${data}T12:00:00-03:00`);
    const diaSemana = dataReferencia.getDay();
    if (diaSemana === 0 || diaSemana === 6) {
      return res.status(400).json({ erro: 'A clínica funciona apenas de segunda a sexta-feira.' });
    }

    // Gera blocos de 50 minutos das 08:00 (480 min) até as 18:00 (1080 min)
    const slots = [];
    for (let minutos = 8 * 60; minutos + 50 <= 18 * 60; minutos += 50) {
      const hora = String(Math.floor(minutos / 60)).padStart(2, '0');
      const min = String(minutos % 60).padStart(2, '0');
      const dataHoraInicio = new Date(`${data}T${hora}:${min}:00-03:00`);

      slots.push({
        medicoId: Number(medicoId),
        dataHoraInicio,
        duracaoMinutos: 50,
        status: 'LIVRE',
      });
    }

    const resultado = await prisma.disponibilidade.createMany({
      data: slots,
      skipDuplicates: true,
    });

    res.status(201).json({
      mensagem: `${resultado.count} horários de 50 minutos criados para o dia ${data}.`,
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao gerar agenda.', detalhe: error.message });
  }
});

router.delete('/agenda/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const slot = await prisma.disponibilidade.findUnique({ where: { id } });

    if (!slot) return res.status(404).json({ erro: 'Horário não encontrado.' });
    if (slot.status === 'AGENDADO') {
      return res.status(400).json({ erro: 'Não é possível excluir um horário já agendado. Cancele a consulta primeiro.' });
    }

    // Horário que já teve consulta (mesmo cancelada) mantém o histórico e não pode ser apagado (chave estrangeira)
    const historico = await prisma.consulta.count({ where: { disponibilidadeId: id } });
    if (historico > 0) {
      return res.status(400).json({ erro: 'Este horário tem histórico de consultas e não pode ser excluído.' });
    }

    await prisma.disponibilidade.delete({ where: { id } });
    res.json({ mensagem: 'Horário removido da agenda.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao remover horário.', detalhe: error.message });
  }
});

// ==========================================
// RF07 + RN06: Gerenciar Consultas (Agendar, Cancelar e Registrar Falta)
// ==========================================

router.get('/pacientes', async (req, res) => {
  const pacientes = await prisma.usuario.findMany({
    where: { tipo: 'PACIENTE' },
    select: { id: true, nome: true, email: true, telefone: true },
  });
  res.json(pacientes);
});

router.get('/consultas', async (req, res) => {
  const consultas = await prisma.consulta.findMany({
    include: {
      paciente: { select: { id: true, nome: true, email: true, telefone: true } },
      disponibilidade: { include: { medico: { include: { especialidade: true } } } },
    },
    orderBy: { disponibilidade: { dataHoraInicio: 'asc' } },
  });
  res.json(consultas);
});

router.post('/consultas', async (req, res) => {
  try {
    const { pacienteId, disponibilidadeId } = req.body;
    if (!pacienteId || !disponibilidadeId) {
      return res.status(400).json({ erro: 'pacienteId e disponibilidadeId são obrigatórios.' });
    }

    const slot = await prisma.disponibilidade.findUnique({
      where: { id: Number(disponibilidadeId) },
    });

    if (!slot || slot.status !== 'LIVRE') {
      return res.status(400).json({ erro: 'Este horário não está disponível.' });
    }

    const [consulta] = await prisma.$transaction([
      prisma.consulta.create({
        data: {
          pacienteId: Number(pacienteId),
          disponibilidadeId: Number(disponibilidadeId),
          status: 'AGENDADA',
        },
      }),
      prisma.disponibilidade.update({
        where: { id: Number(disponibilidadeId) },
        data: { status: 'AGENDADO' },
      }),
    ]);

    res.status(201).json(consulta);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao agendar consulta.', detalhe: error.message });
  }
});

router.patch('/consultas/:id/cancelar', async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Mesma procedure do paciente, mas sem dono (NULL) e sem a trava de 24h (FALSE) — RN06.
    await prisma.$executeRaw`CALL sp_cancelar_consulta(${id}::int, NULL::int, FALSE)`;

    res.json({ mensagem: 'Consulta cancelada e horário liberado na agenda.' });
  } catch (error) {
    tratarErroProcedure(error, res, 'Erro ao cancelar consulta.');
  }
});

router.patch('/consultas/:id/falta', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const consulta = await prisma.consulta.update({
      where: { id },
      data: { status: 'FALTOU' },
    });
    res.json({ mensagem: 'Falta registrada com sucesso.', consulta });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao registrar falta.', detalhe: error.message });
  }
});

// ==========================================
// Rotas que o front já usa e que faltavam no back (T09 Médicos e funcionários)
// ==========================================

// Lista as secretárias (usuários ADMIN)
router.get('/funcionarios', async (req, res) => {
  try {
    const funcionarios = await prisma.usuario.findMany({
      where: { tipo: 'ADMIN' },
      select: { id: true, nome: true, email: true, telefone: true },
      orderBy: { nome: 'asc' },
    });
    res.json(funcionarios);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar funcionários.', detalhe: error.message });
  }
});

// Remove uma secretária (DELETE). Não deixa apagar a si mesma nem a última.
router.delete('/funcionarios/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.usuario.id) {
      return res.status(400).json({ erro: 'Você não pode remover o seu próprio cadastro.' });
    }
    const alvo = await prisma.usuario.findUnique({ where: { id } });
    if (!alvo || alvo.tipo !== 'ADMIN') {
      return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    }
    const totalAdmins = await prisma.usuario.count({ where: { tipo: 'ADMIN' } });
    if (totalAdmins <= 1) {
      return res.status(400).json({ erro: 'A clínica precisa de pelo menos uma secretária.' });
    }
    await prisma.usuario.delete({ where: { id } });
    res.json({ mensagem: 'Funcionário removido.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao remover funcionário.', detalhe: error.message });
  }
});

// Remove um médico (DELETE) junto com seus horários, se ele nunca teve consultas.
router.delete('/medicos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const medico = await prisma.medico.findUnique({ where: { id } });
    if (!medico) return res.status(404).json({ erro: 'Médico não encontrado.' });

    const consultas = await prisma.consulta.count({ where: { disponibilidade: { medicoId: id } } });
    if (consultas > 0) {
      return res.status(400).json({ erro: 'Este médico já tem consultas registradas e não pode ser removido.' });
    }

    await prisma.$transaction([
      prisma.disponibilidade.deleteMany({ where: { medicoId: id } }),
      prisma.medico.delete({ where: { id } }),
    ]);
    res.json({ mensagem: 'Médico removido.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao remover médico.', detalhe: error.message });
  }
});

// ==========================================
// BANCO DE DADOS II: consultas SQL com JOIN (SELECT explícito)
// ==========================================

// Resumo por médico: junta Medico, Especialidade, Disponibilidade e Consulta (JOIN + LEFT JOIN + GROUP BY)
router.get('/relatorio/consultas-por-medico', async (req, res) => {
  try {
    const linhas = await prisma.$queryRaw`
      SELECT m."id"   AS "medicoId",
             m."nome" AS "medico",
             e."nome" AS "especialidade",
             COUNT(c."id")::int                                          AS "total",
             (COUNT(c."id") FILTER (WHERE c."status" = 'AGENDADA'))::int  AS "agendadas",
             (COUNT(c."id") FILTER (WHERE c."status" = 'CANCELADA'))::int AS "canceladas",
             (COUNT(c."id") FILTER (WHERE c."status" = 'FALTOU'))::int    AS "faltas"
        FROM "Medico" m
        JOIN "Especialidade" e       ON e."id" = m."especialidadeId"
        LEFT JOIN "Disponibilidade" d ON d."medicoId" = m."id"
        LEFT JOIN "Consulta" c        ON c."disponibilidadeId" = d."id"
       GROUP BY m."id", m."nome", e."nome"
       ORDER BY e."nome", m."nome"`;
    res.json(linhas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao gerar o relatório.', detalhe: error.message });
  }
});

// Lista detalhada lendo a VIEW vw_consultas_detalhadas (que já faz os JOINs das 5 tabelas)
router.get('/consultas-detalhadas', async (req, res) => {
  try {
    const linhas = await prisma.$queryRaw`
      SELECT * FROM vw_consultas_detalhadas ORDER BY data_hora_inicio`;
    res.json(linhas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar consultas.', detalhe: error.message });
  }
});

module.exports = router;
