// O back guarda horários em UTC. Aqui sempre mostramos no fuso de Brasília.
const TZ = 'America/Sao_Paulo';

export const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }); // 2026-11-23
export const fmtTime = (d) => new Date(d).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
export const fmtDate = (d) => new Date(d).toLocaleDateString('pt-BR', { timeZone: TZ });
export const fmtDateTime = (d) => `${fmtDate(d)} · ${fmtTime(d)}`;
export const hoursUntil = (d) => (new Date(d).getTime() - Date.now()) / 36e5;
export const todayKey = () => dayKey(new Date());
export const normalize = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
