// Única porta de entrada para falar com o back-end.
// As telas só chamam `api.algumaCoisa()`. Para mudar uma rota, edite apenas este arquivo.
import { mock } from './mock.js';

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

async function request(path, { method = 'GET', body, params } = {}) {
  const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)) : '';
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(`${API_URL}${path}${qs}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Não foi possível falar com o servidor. Se acabou de abrir o site, aguarde cerca de 1 minuto e tente de novo.'), { status: 0 });
  }
  let data = null;
  try { data = await res.json(); } catch { /* resposta sem JSON */ }
  if (!res.ok) {
    const msg = data?.erro || data?.error || data?.message || (res.status === 404 ? 'Esta função ainda não existe no back-end.' : `Erro ${res.status}`);
    // O back responde 401 (sem token) ou 403 "Token inválido ou expirado" (middleware auth.js): nos dois casos, desloga.
    const tokenRuim = res.status === 401 || (res.status === 403 && /token/i.test(msg));
    if (token && tokenRuim && path !== '/auth/login') window.dispatchEvent(new Event('auth:expired'));
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return data;
}

// Rotas do back (veja o Manual Técnico, seção 6)
const real = {
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  especialidades: () => request('/especialidades'),
  agenda: (params) => request('/agenda', { params }),
  criarConsulta: (disponibilidadeId) => request('/consultas', { method: 'POST', body: { disponibilidadeId } }),
  minhasConsultas: () => request('/minhas-consultas'),
  cancelarConsulta: (id) => request(`/consultas/${id}/cancelar`, { method: 'PATCH' }),
  remarcarConsulta: (id, novaDisponibilidadeId) => request(`/consultas/${id}/remarcar`, { method: 'PUT', body: { novaDisponibilidadeId } }),
  adminPacientes: () => request('/admin/pacientes'),
  adminConsultas: () => request('/admin/consultas'),
  adminCriarConsulta: (body) => request('/admin/consultas', { method: 'POST', body }),
  adminCancelarConsulta: (id) => request(`/admin/consultas/${id}/cancelar`, { method: 'PATCH' }),
  adminFalta: (id) => request(`/admin/consultas/${id}/falta`, { method: 'PATCH' }),
  adminGerarDia: (body) => request('/admin/agenda/gerar-dia', { method: 'POST', body }),
  adminRemoverHorario: (id) => request(`/admin/agenda/${id}`, { method: 'DELETE' }),
  adminCriarEspecialidade: (body) => request('/admin/especialidades', { method: 'POST', body }),
  adminCriarMedico: (body) => request('/admin/medicos', { method: 'POST', body }),
  adminCriarFuncionario: (body) => request('/admin/funcionarios', { method: 'POST', body }),
  // AINDA NÃO EXISTEM NO BACK (pedir para Geovane e Mikaelly). Se der 404, a tela avisa.
  adminFuncionarios: () => request('/admin/funcionarios'),
  adminRemoverMedico: (id) => request(`/admin/medicos/${id}`, { method: 'DELETE' }),
  adminRemoverFuncionario: (id) => request(`/admin/funcionarios/${id}`, { method: 'DELETE' }),
};

// Normalizadores: se o formato do JSON do back mudar, ajuste só aqui.
const normSlot = (s) => ({ id: s.id, medicoId: s.medicoId ?? s.medico?.id, inicio: s.dataHoraInicio, duracao: s.duracaoMinutos ?? 50, status: s.status });
const normConsulta = (c) => {
  const d = c.disponibilidade || {};
  const medico = d.medico || c.medico || {};
  const esp = medico.especialidade || c.especialidade || {};
  return {
    id: c.id,
    status: c.status,
    inicio: d.dataHoraInicio ?? c.dataHoraInicio,
    disponibilidadeId: c.disponibilidadeId ?? d.id,
    medicoId: medico.id ?? d.medicoId,
    medicoNome: medico.nome ?? '—',
    especialidadeId: esp.id ?? medico.especialidadeId,
    especialidade: esp.nome ?? '—',
    pacienteId: c.pacienteId ?? c.paciente?.id,
    pacienteNome: c.paciente?.nome ?? '—',
  };
};

const impl = USE_MOCK ? mock : real;
export const api = {
  ...impl,
  agenda: async (p) => (await impl.agenda(p)).map(normSlot),
  minhasConsultas: async () => (await impl.minhasConsultas()).map(normConsulta),
  adminConsultas: async () => (await impl.adminConsultas()).map(normConsulta),
};
