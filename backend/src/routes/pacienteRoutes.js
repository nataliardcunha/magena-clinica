const express = require('express');
const prisma = require('../prisma');
const { autenticarToken } = require('../middlewares/auth');
const { tratarErroProcedure } = require('../utils/erroProcedure');

const router = express.Router();

// ==========================================
// RF02: Exibir especialidades, médicos e horários livres
// ==========================================

// Lista todas as especialidades e seus respectivos médicos
router.get('/especialidades', async (req, res) => {
  try {
    const especialidades = await prisma.especialidade.findMany({
      include: {
        medicos: {
          select: { id: true, nome: true, crm: true },
        },
      },
    });
    res.json(especialidades);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar especialidades.', detalhe: error.message });
  }
});

// Lista apenas horários LIVRES filtrando por especialidade/médico e data (AAAA-MM-DD)
router.get('/agenda', async (req, res) => {
  try {
    const { especialidadeId, medicoId, data } = req.query;

    const filtro = {
      status: 'LIVRE',
    };

    if (medicoId) {
      filtro.medicoId = Number(medicoId);
    } else if (especialidadeId) {
      filtro.medico = { especialidadeId: Number(especialidadeId) };
    }

    if (data) {
      filtro.dataHoraInicio = {
        gte: new Date(`${data}T00:00:00-03:00`),
        lte: new Date(`${data}T23:59:59-03:00`),
      };
    }

    const horarios = await prisma.disponibilidade.findMany({
      where: filtro,
      include: {
        medico: {
          include: { especialidade: true },
        },
      },
      orderBy: { dataHoraInicio: 'asc' },
    });

    res.json(horarios);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar horários disponíveis.', detalhe: error.message });
  }
});

// ==========================================
// RF03: Agendar consulta online (Exige login do paciente)
// ==========================================

router.post('/consultas', autenticarToken, async (req, res) => {
  try {
    const pacienteId = req.usuario.id;
    const { disponibilidadeId } = req.body;

    if (!disponibilidadeId) {
      return res.status(400).json({ erro: 'Informe o disponibilidadeId do horário escolhido.' });
    }

    // BANCO DE DADOS II: a regra inteira roda dentro da stored procedure sp_agendar_consulta
    // (sql/02_procedimentos.sql): valida RN02 e RN04, insere a consulta e marca o horário como
    // AGENDADO, tudo em uma única transação. Se algo falhar, o banco desfaz tudo.
    // Os "::int" garantem o tipo certo, pois o Prisma pode enviar números como bigint.
    await prisma.$executeRaw`CALL sp_agendar_consulta(${pacienteId}::int, ${Number(disponibilidadeId)}::int)`;

    const consulta = await prisma.consulta.findFirst({
      where: { pacienteId, disponibilidadeId: Number(disponibilidadeId), status: 'AGENDADA' },
      include: {
        disponibilidade: {
          include: { medico: { include: { especialidade: true } } },
        },
      },
    });

    res.status(201).json(consulta);
  } catch (error) {
    tratarErroProcedure(error, res, 'Erro ao agendar consulta.');
  }
});

// ==========================================
// RNF01 (LGPD) + RN05: Ver apenas as próprias consultas
// ==========================================

router.get('/minhas-consultas', autenticarToken, async (req, res) => {
  try {
    const consultas = await prisma.consulta.findMany({
      where: { pacienteId: req.usuario.id },
      include: {
        disponibilidade: {
          include: { medico: { include: { especialidade: true } } },
        },
      },
      orderBy: { disponibilidade: { dataHoraInicio: 'asc' } },
    });

    res.json(consultas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar suas consultas.', detalhe: error.message });
  }
});

// ==========================================
// RF04 + RN02 + RN03: Cancelar consulta (24h de antecedência) e liberar vaga
// ==========================================

router.patch('/consultas/:id/cancelar', autenticarToken, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pacienteId = req.usuario.id;

    // BANCO DE DADOS II: sp_cancelar_consulta(consulta, paciente, exigir_24h) valida RN05 (só o dono),
    // RN03 (24h de antecedência), cancela a consulta e devolve a vaga (LIVRE) na mesma transação.
    await prisma.$executeRaw`CALL sp_cancelar_consulta(${id}::int, ${pacienteId}::int, TRUE)`;

    res.json({ mensagem: 'Consulta cancelada com sucesso e vaga liberada na agenda.' });
  } catch (error) {
    tratarErroProcedure(error, res, 'Erro ao cancelar consulta.');
  }
});

// ==========================================
// RN03: Remarcar consulta (24h de antecedência)
// ==========================================

router.put('/consultas/:id/remarcar', autenticarToken, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pacienteId = req.usuario.id;
    const { novaDisponibilidadeId } = req.body;

    if (!novaDisponibilidadeId) {
      return res.status(400).json({ erro: 'Informe o novaDisponibilidadeId.' });
    }

    const consulta = await prisma.consulta.findUnique({
      where: { id },
      include: { disponibilidade: true },
    });

    if (!consulta || consulta.pacienteId !== pacienteId) {
      return res.status(403).json({ erro: 'Consulta não encontrada ou sem permissão.' });
    }

    if (consulta.status !== 'AGENDADA') {
      return res.status(400).json({ erro: 'Apenas consultas agendadas podem ser remarcadas.' });
    }

    // RN03: Antecedência mínima de 24 horas
    const vinteQuatroHorasMs = 24 * 60 * 60 * 1000;
    const diferencaMs = new Date(consulta.disponibilidade.dataHoraInicio) - new Date();

    if (diferencaMs < vinteQuatroHorasMs) {
      return res.status(400).json({
        erro: 'A remarcação exige antecedência mínima de 24 horas.',
      });
    }

    const novoSlot = await prisma.disponibilidade.findUnique({
      where: { id: Number(novaDisponibilidadeId) },
    });

    if (!novoSlot || novoSlot.status !== 'LIVRE') {
      return res.status(400).json({ erro: 'O novo horário escolhido não está disponível.' });
    }

    // Libera o horário antigo, ocupa o novo e atualiza a consulta
    const [, , consultaAtualizada] = await prisma.$transaction([
      prisma.disponibilidade.update({
        where: { id: consulta.disponibilidadeId },
        data: { status: 'LIVRE' },
      }),
      prisma.disponibilidade.update({
        where: { id: Number(novaDisponibilidadeId) },
        data: { status: 'AGENDADO' },
      }),
      prisma.consulta.update({
        where: { id },
        data: { disponibilidadeId: Number(novaDisponibilidadeId) },
        include: {
          disponibilidade: {
            include: { medico: { include: { especialidade: true } } },
          },
        },
      }),
    ]);

    res.json({ mensagem: 'Consulta remarcada com sucesso.', consulta: consultaAtualizada });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao remarcar consulta.', detalhe: error.message });
  }
});

module.exports = router;