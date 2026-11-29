// As stored procedures (sql/02_procedimentos.sql) levantam erros no formato "RNxx: mensagem".
// Esta função acha esse texto dentro do erro do Prisma e responde com o status HTTP certo.
const STATUS_POR_REGRA = { RN00: 404, RN05: 403 }; // as demais regras (RN01, RN02, RN03, RN04) viram 400

function tratarErroProcedure(error, res, mensagemPadrao) {
  const texto = [error?.meta?.message, error?.message].filter(Boolean).join('\n');
  const achou = texto.match(/(RN0\d):\s*([^`\n"]+)/);
  if (!achou) {
    return res.status(500).json({ erro: mensagemPadrao, detalhe: error?.message });
  }
  return res.status(STATUS_POR_REGRA[achou[1]] || 400).json({ erro: achou[2].trim() });
}

module.exports = { tratarErroProcedure };
