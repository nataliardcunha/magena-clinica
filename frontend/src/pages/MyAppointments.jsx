import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { fmtDateTime, hoursUntil } from '../services/format.js';
import { useSlots } from '../hooks/useSlots.js';
import { ConfirmModal, Modal } from '../components/Modal.jsx';
import MonthCalendar from '../components/MonthCalendar.jsx';
import TimeGrid from '../components/TimeGrid.jsx';
import StatusPill, { Legend } from '../components/StatusPill.jsx';

// Remarcar: mesmo médico, novo dia e horário (PUT /consultas/:id/remarcar). Extra além do escopo mínimo.
function RescheduleModal({ consulta, onClose, onDone }) {
  const toast = useToast();
  const { byDay, loading } = useSlots({ medicoId: consulta.medicoId }, !!consulta.medicoId);
  const [day, setDay] = useState(null);
  const [slotId, setSlotId] = useState(null);
  const [saving, setSaving] = useState(false);
  const available = useMemo(() => new Set(byDay.keys()), [byDay]);
  const daySlots = day ? byDay.get(day) ?? [] : [];
  const slot = daySlots.find((s) => s.id === slotId);

  async function confirmar() {
    setSaving(true);
    try { await api.remarcarConsulta(consulta.id, slot.id); toast.success('Consulta remarcada com sucesso!'); onDone(); }
    catch (e) { toast.error(e.message); } finally { setSaving(false); }
  }
  return (
    <Modal open wide onClose={onClose}>
      <h2>Remarcar consulta</h2>
      <p className="muted center">{consulta.especialidade} · {consulta.medicoNome} · atual: {fmtDateTime(consulta.inicio)}</p>
      <div className="resched-grid">
        <MonthCalendar availableDays={available} selected={day} onSelect={(d) => { setDay(d); setSlotId(null); }} />
        <div><TimeGrid slots={daySlots} selectedId={slotId} onSelect={setSlotId} />{loading && <p className="muted small">Buscando horários...</p>}</div>
      </div>
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={onClose}>Cancelar remarcação</button>
        <button className="btn btn-primary" disabled={!slot || saving} onClick={confirmar}>{saving ? 'Aguarde...' : 'Confirmar remarcação'}</button>
      </div>
    </Modal>
  );
}

export default function MyAppointments() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [toResched, setToResched] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.minhasConsultas().then(setList).catch((e) => { toast.error(e.message); setList([]); }), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  // Só "Próximas" (histórico fica para o próximo incremento)
  const upcoming = (list ?? []).filter((c) => c.status === 'AGENDADA' && new Date(c.inicio) > new Date()).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));

  async function cancelar() {
    setBusy(true);
    try { await api.cancelarConsulta(toCancel.id); toast.success('Consulta cancelada. A vaga voltou a ficar disponível.'); setToCancel(null); load(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1 className="page-title">Minhas consultas</h1><p className="muted">Você vê apenas as suas consultas.</p></div><Link to="/agendar" className="btn btn-primary">+ Nova consulta</Link></div>
      <div className="card table-card">
        {list === null ? <p className="muted">Carregando...</p> : !upcoming.length ? (
          <div className="empty-box">Você não tem consultas futuras. <Link to="/agendar" className="link">Agende agora</Link>.</div>
        ) : (
          <table className="table"><thead><tr><th>Data e horário</th><th>Especialidade</th><th>Médico</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>{upcoming.map((c) => { const locked = hoursUntil(c.inicio) < 24; return (
              <tr key={c.id}>
                <td><b>{fmtDateTime(c.inicio)}</b></td><td>{c.especialidade}</td><td>{c.medicoNome}</td><td><StatusPill status={c.status} /></td>
                <td><div className="row">
                  <button className="btn btn-outline btn-sm" disabled={locked} onClick={() => setToResched(c)}>Remarcar</button>
                  <button className="btn btn-danger-outline btn-sm" disabled={locked} onClick={() => setToCancel(c)}>Cancelar</button></div>
                  {locked && <small className="error-text">Faltam menos de 24h: não é possível alterar.</small>}</td>
              </tr>); })}</tbody></table>
        )}
      </div>
      <Legend />
      <p className="note">Só é possível cancelar ou remarcar com 24h de antecedência. Ao cancelar, a vaga volta a ficar disponível.</p>
      <ConfirmModal open={!!toCancel} danger title="Confirmar cancelamento?" text="Esta ação não pode ser desfeita." loading={busy} confirmLabel="Sim, cancelar" onClose={() => setToCancel(null)} onConfirm={cancelar}
        detail={toCancel && <><b>{toCancel.especialidade} · {toCancel.medicoNome}</b><br />{fmtDateTime(toCancel.inicio)}</>} />
      {toResched && <RescheduleModal consulta={toResched} onClose={() => setToResched(null)} onDone={() => { setToResched(null); load(); }} />}
    </div>
  );
}
