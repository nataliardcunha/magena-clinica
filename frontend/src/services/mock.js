// Back-end de mentira (só na memória do navegador) para trabalhar sem a API.
// Ative com VITE_USE_MOCK=true. Os formatos de resposta imitam os do back de verdade.
import { dayKey } from './format.js';

const delay = (v, ms = 250) => new Promise((r) => setTimeout(() => r(structuredClone(v)), ms));
const fail = (msg, status = 400) => Promise.reject(Object.assign(new Error(msg), { status }));
let nextId = 100;

const especialidades = [{ id: 1, nome: 'Cardiologia' }, { id: 2, nome: 'Dermatologia' }, { id: 3, nome: 'Pediatria' }];
const medicos = [
  { id: 1, nome: 'Dr. Carlos Mendes', crm: 'CRM-MG 1001', especialidadeId: 1 },
  { id: 2, nome: 'Dra. Mariana Lima', crm: 'CRM-MG 1002', especialidadeId: 2 },
  { id: 3, nome: 'Dr. Roberto Alves', crm: 'CRM-MG 1003', especialidadeId: 3 },
];
const usuarios = [
  { id: 1, nome: 'Ana Paula', email: 'secretaria1@clinica.com', senha: '123456', tipo: 'ADMIN', telefone: '' },
  { id: 2, nome: 'Beatriz Souza', email: 'secretaria2@clinica.com', senha: '123456', tipo: 'ADMIN', telefone: '' },
  { id: 3, nome: 'Ana Silva', email: 'paciente@email.com', senha: '123456', tipo: 'PACIENTE', telefone: '(38) 99999-9999' },
];
const disp = [];
const consultas = [];

const weekday = (key) => new Date(`${key}T12:00:00-03:00`).getUTCDay();
function gerar(medicoId, key) {
  for (let i = 0; i < 12; i++) {
    const m = 8 * 60 + i * 50;
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    disp.push({ id: nextId++, medicoId, dataHoraInicio: new Date(`${key}T${hh}:${mm}:00-03:00`).toISOString(), duracaoMinutos: 50, status: 'LIVRE' });
  }
}
for (let d = 1; d <= 20; d++) {
  const key = dayKey(new Date(Date.now() + d * 864e5));
  if ([0, 6].includes(weekday(key))) continue;
  medicos.forEach((m) => gerar(m.id, key));
}

const medicoRaw = (id) => {
  const m = medicos.find((x) => x.id === id);
  return m && { ...m, especialidade: especialidades.find((e) => e.id === m.especialidadeId) };
};
const slotRaw = (d) => ({ ...d, medico: medicoRaw(d.medicoId) });
const consultaRaw = (c) => {
  const u = usuarios.find((x) => x.id === c.pacienteId);
  return { ...c, paciente: { id: u.id, nome: u.nome }, disponibilidade: slotRaw(disp.find((d) => d.id === c.disponibilidadeId)) };
};
const me = () => JSON.parse(localStorage.getItem('usuario') || 'null');
const hours = (id) => (new Date(disp.find((d) => d.id === id).dataHoraInicio) - Date.now()) / 36e5;

function agendar(pacienteId, dispId) {
  const d = disp.find((x) => x.id === dispId);
  if (!d || d.status !== 'LIVRE') return fail('Este horário já está ocupado.', 409);
  const clash = consultas.some((c) => c.pacienteId === pacienteId && c.status === 'AGENDADA' && disp.find((x) => x.id === c.disponibilidadeId).dataHoraInicio === d.dataHoraInicio);
  if (clash) return fail('O paciente já tem uma consulta neste mesmo horário.', 409);
  d.status = 'AGENDADO';
  const c = { id: nextId++, pacienteId, disponibilidadeId: dispId, status: 'AGENDADA' };
  consultas.push(c);
  return delay(consultaRaw(c));
}
const liberar = (c) => { disp.find((d) => d.id === c.disponibilidadeId).status = 'LIVRE'; };
const semSenha = ({ senha, ...u }) => u;

export const mock = {
  login: async ({ email, senha }) => {
    const u = usuarios.find((x) => x.email === email && x.senha === senha);
    if (!u) return fail('E-mail ou senha incorretos.', 401);
    return delay({ token: `mock-${u.id}`, usuario: { id: u.id, nome: u.nome, email: u.email, tipo: u.tipo } });
  },
  register: async ({ nome, email, senha, telefone }) => {
    if (usuarios.some((u) => u.email === email)) return fail('Este e-mail já está cadastrado.', 409);
    usuarios.push({ id: nextId++, nome, email, senha, telefone, tipo: 'PACIENTE' });
    return delay({ mensagem: 'Cadastro realizado' });
  },
  especialidades: () => delay(especialidades.map((e) => ({ ...e, medicos: medicos.filter((m) => m.especialidadeId === e.id) }))),
  agenda: ({ especialidadeId, medicoId, data } = {}) => {
    let list = disp.filter((d) => d.status === 'LIVRE');
    if (medicoId) list = list.filter((d) => d.medicoId === Number(medicoId));
    if (especialidadeId) list = list.filter((d) => medicos.find((m) => m.id === d.medicoId).especialidadeId === Number(especialidadeId));
    if (data) list = list.filter((d) => dayKey(d.dataHoraInicio) === data);
    return delay(list.sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio)).map(slotRaw));
  },
  criarConsulta: (id) => agendar(me().id, id),
  minhasConsultas: () => delay(consultas.filter((c) => c.pacienteId === me().id).map(consultaRaw)),
  cancelarConsulta: (id) => {
    const c = consultas.find((x) => x.id === id);
    if (hours(c.disponibilidadeId) < 24) return fail('Só é possível cancelar com 24h de antecedência.');
    c.status = 'CANCELADA';
    liberar(c);
    return delay({ ok: true });
  },
  remarcarConsulta: (id, novaId) => {
    const c = consultas.find((x) => x.id === id);
    if (hours(c.disponibilidadeId) < 24) return fail('Só é possível remarcar com 24h de antecedência.');
    const n = disp.find((d) => d.id === novaId);
    if (!n || n.status !== 'LIVRE') return fail('Este horário já está ocupado.', 409);
    liberar(c);
    n.status = 'AGENDADO';
    c.disponibilidadeId = novaId;
    return delay(consultaRaw(c));
  },
  adminPacientes: () => delay(usuarios.filter((u) => u.tipo === 'PACIENTE').map(semSenha)),
  adminConsultas: () => delay(consultas.map(consultaRaw)),
  adminCriarConsulta: ({ pacienteId, disponibilidadeId }) => agendar(pacienteId, disponibilidadeId),
  adminCancelarConsulta: (id) => {
    const c = consultas.find((x) => x.id === id);
    c.status = 'CANCELADA';
    liberar(c);
    return delay({ ok: true });
  },
  adminFalta: (id) => { consultas.find((x) => x.id === id).status = 'FALTOU'; return delay({ ok: true }); },
  adminGerarDia: ({ medicoId, data }) => {
    if ([0, 6].includes(weekday(data))) return fail('Não é possível gerar agenda para sábado ou domingo.');
    // Igual ao back: se o dia já existe, não dá erro, só informa 0 horários criados
    const existe = disp.some((d) => d.medicoId === Number(medicoId) && dayKey(d.dataHoraInicio) === data);
    if (!existe) gerar(Number(medicoId), data);
    return delay({ mensagem: `${existe ? 0 : 12} horários de 50 minutos criados para o dia ${data}.` });
  },
  adminRemoverHorario: (id) => {
    const i = disp.findIndex((d) => d.id === id);
    if (disp[i].status === 'AGENDADO') return fail('Não é possível excluir um horário já agendado.');
    disp.splice(i, 1);
    return delay({ ok: true });
  },
  adminCriarEspecialidade: ({ nome }) => { especialidades.push({ id: nextId++, nome }); return delay({ ok: true }); },
  adminCriarMedico: ({ nome, crm, especialidadeId }) => { medicos.push({ id: nextId++, nome, crm, especialidadeId: Number(especialidadeId) }); return delay({ ok: true }); },
  adminCriarFuncionario: ({ nome, email, senha, telefone }) => { usuarios.push({ id: nextId++, nome, email, senha, telefone, tipo: 'ADMIN' }); return delay({ ok: true }); },
  adminFuncionarios: () => delay(usuarios.filter((u) => u.tipo === 'ADMIN').map(semSenha)),
  adminRemoverMedico: (id) => { medicos.splice(medicos.findIndex((m) => m.id === id), 1); return delay({ ok: true }); },
  adminRemoverFuncionario: (id) => { usuarios.splice(usuarios.findIndex((u) => u.id === id), 1); return delay({ ok: true }); },
};
