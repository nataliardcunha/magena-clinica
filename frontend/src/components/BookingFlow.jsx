import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { useSlots } from '../hooks/useSlots.js';
import { useToast } from '../context/ToastContext.jsx';
import { fmtDateTime } from '../services/format.js';
import MonthCalendar from './MonthCalendar.jsx';
import TimeGrid from './TimeGrid.jsx';
import Icon from './Icon.jsx';

// Fluxo de 3 passos: especialidade -> dia -> horário. Usado pelo paciente (Agendar)
// e pela secretaria (Agendar para paciente, via leftTop).
export default function BookingFlow({ initialEspId, leftTop, summaryExtra, canConfirm = true, confirmLabel = 'Confirmar agendamento', onConfirm }) {
  const toast = useToast();
  const [esps, setEsps] = useState([]);
  const [espId, setEspId] = useState(initialEspId ? Number(initialEspId) : null);
  const [medicoId, setMedicoId] = useState('');
  const [day, setDay] = useState(null);
  const [slotId, setSlotId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.especialidades().then(setEsps).catch((e) => toast.error(e.message)); }, []); // eslint-disable-line

  const esp = esps.find((e) => e.id === espId);
  const medicos = esp?.medicos ?? [];
  const allMedicos = useMemo(() => esps.flatMap((e) => e.medicos ?? []), [esps]);
  const { byDay, loading, error, reload } = useSlots({ especialidadeId: espId, medicoId: medicoId || undefined }, !!espId);
  const availableDays = useMemo(() => new Set(byDay.keys()), [byDay]);
  const daySlots = day ? byDay.get(day) ?? [] : [];
  const slot = daySlots.find((s) => s.id === slotId);
  const medicoNome = slot ? allMedicos.find((m) => m.id === slot.medicoId)?.nome : medicos.length === 1 ? medicos[0].nome : null;

  const pickEsp = (id) => { setEspId(id); setMedicoId(''); setDay(null); setSlotId(null); };

  async function confirmar() {
    setSaving(true);
    try { await onConfirm(slot); }
    catch (e) { toast.error(e.message); setSlotId(null); reload(); }
    finally { setSaving(false); }
  }

  return (
    <div className="booking-grid">
      <section className="card">
        {leftTop}
        <h2 className="step-title">{leftTop ? '2. Especialidade' : '1. Especialidade'}</h2>
        <div className="option-list">
          {esps.map((e) => (
            <button type="button" key={e.id} className={`option ${espId === e.id ? 'selected' : ''}`} onClick={() => pickEsp(e.id)}>
              <span className="radio" /><span><b>{e.nome}</b><small>{(e.medicos ?? []).map((m) => m.nome).join(', ') || 'Sem médico cadastrado'}</small></span>
            </button>
          ))}
          {!esps.length && <p className="muted">Carregando especialidades...</p>}
        </div>
        {medicos.length > 1 && (
          <div className="field"><label htmlFor="med">Médico</label>
            <select id="med" value={medicoId} onChange={(e) => { setMedicoId(e.target.value); setDay(null); setSlotId(null); }}>
              <option value="">Todos</option>{medicos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select></div>
        )}
        <p className="muted small">Cada consulta dura 50 minutos. Atendimento de segunda a sexta, das 8h às 18h.</p>
      </section>

      <section className="card">
        <h2 className="step-title">{leftTop ? '3. Escolha o dia' : '2. Escolha o dia'}</h2>
        <MonthCalendar availableDays={availableDays} selected={day} onSelect={(d) => { setDay(d); setSlotId(null); }} />
        {loading && <p className="muted small">Buscando horários...</p>}
        {error && <p className="error-text">{error}</p>}
        {espId && !loading && !error && !availableDays.size && <p className="muted small">Nenhum horário livre para esta especialidade no momento.</p>}
      </section>

      <section className="card">
        <h2 className="step-title">{leftTop ? '4. Escolha o horário' : '3. Escolha o horário'}</h2>
        <TimeGrid slots={daySlots} selectedId={slotId} onSelect={setSlotId} />
        <p className="muted small">Consultas de 50 minutos</p>
        <div className="summary">
          <b>Resumo do agendamento</b>
          {summaryExtra}
          <p><Icon name="stethoscope" size={18} /> {esp?.nome ?? 'Ainda não escolhido'}</p>
          <p><Icon name="user" size={18} /> {medicoNome ?? 'Ainda não escolhido'}</p>
          <p><Icon name="calendar" size={18} /> {slot ? fmtDateTime(slot.inicio) : 'Ainda não escolhido'}</p>
        </div>
        <button className="btn btn-primary btn-block" disabled={!slot || !canConfirm || saving} onClick={confirmar}>{saving ? 'Agendando...' : confirmLabel}</button>
        <button className="btn btn-danger-outline btn-block" onClick={() => { setDay(null); setSlotId(null); }} disabled={!day}>Limpar seleção</button>
      </section>
    </div>
  );
}
