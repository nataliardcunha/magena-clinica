import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { normalize } from '../../services/format.js';
import BookingFlow from '../../components/BookingFlow.jsx';
import Icon from '../../components/Icon.jsx';

// Mesma tela de Agendar, com busca do paciente (POST /admin/consultas)
export default function AdminBook() {
  const toast = useToast();
  const nav = useNavigate();
  const [pacientes, setPacientes] = useState([]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  useEffect(() => { api.adminPacientes().then(setPacientes).catch((e) => toast.error(e.message)); }, []); // eslint-disable-line

  const found = q.trim() ? pacientes.filter((p) => normalize(`${p.nome} ${p.telefone ?? ''} ${p.email ?? ''}`).includes(normalize(q))).slice(0, 5) : [];

  const picker = (
    <div>
      <h2 className="step-title">1. Paciente</h2>
      <div className="field"><label htmlFor="bp">Buscar paciente</label><div className="search"><Icon name="search" size={18} /><input id="bp" placeholder="Nome, telefone ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {found.map((p) => <button type="button" key={p.id} className="option" onClick={() => { setSel(p); setQ(''); }}><span className="avatar">{p.nome[0]}</span><span><b>{p.nome}</b><small>{p.telefone || p.email}</small></span></button>)}
      {q.trim() && !found.length && <p className="muted small">Nenhum paciente encontrado.</p>}
      {sel && <div className="selected-patient"><span className="avatar">{sel.nome[0]}</span><span><b>{sel.nome}</b><small>{sel.telefone || sel.email}</small></span></div>}
    </div>
  );

  return (
    <div className="page">
      <h1 className="page-title">Agendar para paciente</h1><p className="muted">Use quando o paciente ligar para a clínica.</p>
      <BookingFlow leftTop={picker} canConfirm={!!sel} summaryExtra={<p><Icon name="user" size={18} /> Paciente: {sel?.nome ?? 'Ainda não escolhido'}</p>}
        onConfirm={async (slot) => {
          await api.adminCriarConsulta({ pacienteId: sel.id, disponibilidadeId: slot.id });
          toast.success(`Consulta agendada para ${sel.nome}.`);
          nav('/admin/consultas');
        }} />
    </div>
  );
}
