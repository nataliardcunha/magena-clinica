import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { dayKey, fmtDateTime } from '../../services/format.js';
import { ConfirmModal } from '../../components/Modal.jsx';
import StatusPill, { Legend } from '../../components/StatusPill.jsx';

// Primeira tela da secretaria: todas as consultas, com filtros. A secretaria cancela sem trava de 24h (RN06).
export default function AdminAppointments() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [f, setF] = useState({ data: '', esp: '', medico: '' });
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.adminConsultas().then(setList).catch((e) => { toast.error(e.message); setList([]); }), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const all = list ?? [];
  const esps = useMemo(() => [...new Set(all.map((c) => c.especialidade))], [all]);
  const meds = useMemo(() => [...new Set(all.map((c) => c.medicoNome))], [all]);
  const shown = all
    .filter((c) => (!f.data || dayKey(c.inicio) === f.data) && (!f.esp || c.especialidade === f.esp) && (!f.medico || c.medicoNome === f.medico))
    .sort((a, b) => new Date(b.inicio) - new Date(a.inicio));

  async function falta(c) {
    try { await api.adminFalta(c.id); toast.success('Falta registrada.'); load(); } catch (e) { toast.error(e.message); }
  }
  async function cancelar() {
    setBusy(true);
    try { await api.adminCancelarConsulta(toCancel.id); toast.success('Consulta cancelada. A vaga foi liberada na agenda.'); setToCancel(null); load(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1 className="page-title">Consultas</h1><p className="muted">Gerencie os agendamentos da clínica.</p></div><Link to="/admin/agendar" className="btn btn-primary">+ Agendar para paciente</Link></div>
      <div className="filters">
        <div className="field"><label htmlFor="fd">Data</label><input id="fd" type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} /></div>
        <div className="field"><label htmlFor="fe">Especialidade</label><select id="fe" value={f.esp} onChange={(e) => setF({ ...f, esp: e.target.value })}><option value="">Todas</option>{esps.map((e) => <option key={e}>{e}</option>)}</select></div>
        <div className="field"><label htmlFor="fm">Médico</label><select id="fm" value={f.medico} onChange={(e) => setF({ ...f, medico: e.target.value })}><option value="">Todos</option>{meds.map((e) => <option key={e}>{e}</option>)}</select></div>
      </div>
      <div className="card table-card">
        {list === null ? <p className="muted">Carregando...</p> : !shown.length ? <div className="empty-box">Nenhuma consulta encontrada.</div> : (
          <table className="table"><thead><tr><th>Paciente</th><th>Médico</th><th>Especialidade</th><th>Data e hora</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>{shown.map((c) => (
              <tr key={c.id}><td><b>{c.pacienteNome}</b></td><td>{c.medicoNome}</td><td>{c.especialidade}</td><td>{fmtDateTime(c.inicio)}</td><td><StatusPill status={c.status} /></td>
                <td>{c.status === 'AGENDADA' && <div className="row"><button className="btn btn-outline btn-sm" onClick={() => falta(c)}>Faltou</button><button className="btn btn-danger-outline btn-sm" onClick={() => setToCancel(c)}>Cancelar</button></div>}</td></tr>))}</tbody></table>
        )}
      </div>
      <Legend />
      <ConfirmModal open={!!toCancel} danger title="Confirmar cancelamento?" text="A vaga será liberada para novos agendamentos." loading={busy} confirmLabel="Sim, cancelar" onClose={() => setToCancel(null)} onConfirm={cancelar}
        detail={toCancel && <><b>{toCancel.pacienteNome} · {toCancel.especialidade}</b><br />{fmtDateTime(toCancel.inicio)}</>} />
    </div>
  );
}
