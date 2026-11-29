import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { fmtTime, todayKey } from '../../services/format.js';
import { ConfirmModal } from '../../components/Modal.jsx';

const addDays = (key, n) => new Date(new Date(`${key}T12:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);

// O back gera a agenda do dia inteiro (50 min, 08:00 às 18:00, seg a sex): POST /admin/agenda/gerar-dia.
// Por isso a tela é "gerar horários" e não "escolher início e fim" como no Figma.
export default function AdminAvailability() {
  const toast = useToast();
  const [medicos, setMedicos] = useState([]);
  const [medicoId, setMedicoId] = useState('');
  const [data, setData] = useState(addDays(todayKey(), 1));
  const [slots, setSlots] = useState([]);
  const [busy, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState(null);

  useEffect(() => {
    api.especialidades().then((es) => { const m = es.flatMap((e) => (e.medicos ?? []).map((x) => ({ ...x, esp: e.nome }))); setMedicos(m); if (m[0]) setMedicoId(String(m[0].id)); }).catch((e) => toast.error(e.message));
  }, []); // eslint-disable-line

  const load = useCallback(async () => {
    if (!medicoId || !data) return setSlots([]);
    try { setSlots(await api.agenda({ medicoId, data })); } catch (e) { toast.error(e.message); }
  }, [medicoId, data]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  // O back responde "N horários de 50 minutos criados para o dia ..." (N = 0 se o dia já existia)
  async function gerar(medicoIds, dias) {
    setBusy(true);
    let criados = 0; let falhas = 0;
    for (const id of medicoIds) {
      for (const d of dias) {
        try { const r = await api.adminGerarDia({ medicoId: Number(id), data: d }); criados += parseInt(r?.mensagem, 10) || 0; } catch { falhas++; }
      }
    }
    setBusy(false);
    (falhas ? toast.error : toast.success)(`${criados} horário(s) criado(s)${falhas ? `; ${falhas} chamada(s) falharam` : criados ? '' : ' (esses dias já tinham horários)'}.`);
    load();
  }
  // próximos N dias úteis a partir da data escolhida (inclusive)
  const diasUteis = (n) => {
    const out = []; let k = data;
    while (out.length < n) { const dow = new Date(`${k}T12:00:00Z`).getUTCDay(); if (dow !== 0 && dow !== 6) out.push(k); k = addDays(k, 1); }
    return out;
  };
  async function remover() {
    try { await api.adminRemoverHorario(toRemove.id); toast.success('Horário removido.'); setToRemove(null); load(); } catch (e) { toast.error(e.message); setToRemove(null); }
  }
  const med = medicos.find((m) => String(m.id) === medicoId);

  return (
    <div className="page">
      <h1 className="page-title">Disponibilidade</h1><p className="muted">Gere os horários de atendimento de cada médico.</p>
      <div className="two-col">
        <section className="card">
          <h2 className="step-title">Gerar horários</h2>
          <div className="field"><label htmlFor="am">Médico</label><select id="am" value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>{medicos.map((m) => <option key={m.id} value={m.id}>{m.nome} · {m.esp}</option>)}</select></div>
          <div className="field"><label htmlFor="ad">Data</label><input id="ad" type="date" min={todayKey()} value={data} onChange={(e) => setData(e.target.value)} /></div>
          <p className="muted small">Blocos de 50 minutos, das 8h às 18h, de segunda a sexta. Fins de semana são recusados.</p>
          <button className="btn btn-primary btn-block" disabled={busy || !medicoId} onClick={() => gerar([medicoId], [data])}>Gerar horários do dia</button>
          <button className="btn btn-outline btn-block" disabled={busy || !medicoId} onClick={() => gerar([medicoId], diasUteis(10))}>Gerar 10 dias úteis (este médico)</button>
          <button className="btn btn-outline btn-block" disabled={busy || !medicos.length} onClick={() => gerar(medicos.map((m) => m.id), diasUteis(10))}>Gerar 10 dias úteis (todos os médicos)</button>
        </section>
        <section className="card">
          <h2 className="step-title">Horários livres de {med?.nome ?? '...'}</h2>
          {!slots.length ? <div className="empty-box">Nenhum horário livre nesta data. Gere os horários ao lado.</div> : (
            <div className="slot-list">{slots.map((s) => <div key={s.id} className="slot-row"><b>{fmtTime(s.inicio)}</b><button className="btn btn-danger-outline btn-sm" onClick={() => setToRemove(s)}>Remover</button></div>)}</div>
          )}
          <p className="muted small">Horários já agendados não aparecem aqui e não podem ser removidos.</p>
        </section>
      </div>
      <ConfirmModal open={!!toRemove} danger title="Remover horário?" text="O calendário do médico será atualizado." confirmLabel="Sim, remover" onClose={() => setToRemove(null)} onConfirm={remover}
        detail={toRemove && <><b>{med?.nome}</b><br />{data.split('-').reverse().join('/')} · {fmtTime(toRemove.inicio)}</>} />
    </div>
  );
}
