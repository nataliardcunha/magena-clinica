import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { normalize } from '../../services/format.js';
import BookingFlow from '../../components/BookingFlow.jsx';
import Icon from '../../components/Icon.jsx';

// Mesma tela de Agendar, com busca OU cadastro rápido do paciente
export default function AdminBook() {
  const toast = useToast();
  const nav = useNavigate();
  const [pacientes, setPacientes] = useState([]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);

  // Estados para o cadastro rápido quando o paciente liga na clínica
  const [cadastrando, setCadastrando] = useState(false);
  const [salvandoPaciente, setSalvandoPaciente] = useState(false);
  const [novo, setNovo] = useState({ nome: '', telefone: '', email: '', senha: '' });

  async function carregarPacientes() {
    try {
      const lista = await api.adminPacientes();
      setPacientes(lista);
      return lista;
    } catch (e) {
      toast.error(e.message);
      return [];
    }
  }

  useEffect(() => {
    carregarPacientes();
  }, []); // eslint-disable-line

  const found = q.trim()
    ? pacientes.filter((p) => normalize(`${p.nome} ${p.telefone ?? ''} ${p.email ?? ''}`).includes(normalize(q))).slice(0, 5)
    : [];

  async function criarPacienteRapido(e) {
    e.preventDefault();
    if (!novo.nome.trim() || !novo.email.trim() || novo.senha.length < 6) {
      return toast.error('Preencha nome, e-mail válido e senha com no mínimo 6 caracteres.');
    }

    setSalvandoPaciente(true);
    try {
      await api.register({
        nome: novo.nome.trim(),
        email: novo.email.trim(),
        telefone: novo.telefone.trim(),
        senha: novo.senha,
      });

      const listaAtualizada = await carregarPacientes();
      const recemCriado = listaAtualizada.find(
        (p) => p.email.toLowerCase() === novo.email.trim().toLowerCase()
      );

      if (recemCriado) setSel(recemCriado);
      toast.success(`Paciente ${novo.nome.trim()} cadastrado e selecionado!`);
      setNovo({ nome: '', telefone: '', email: '', senha: '' });
      setCadastrando(false);
      setQ('');
    } catch (err) {
      toast.error(err.message || 'Erro ao cadastrar paciente.');
    } finally {
      setSalvandoPaciente(false);
    }
  }

  const picker = (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <h2 className="step-title" style={{ margin: 0 }}>1. Paciente</h2>
        <button
          type="button"
          className="btn btn-outline"
          style={{ padding: '0.4rem 0.8rem', fontSize: '0.875rem' }}
          onClick={() => setCadastrando(!cadastrando)}
        >
          {cadastrando ? '← Voltar para busca' : '+ Novo paciente'}
        </button>
      </div>

      {!cadastrando ? (
        <>
          <div className="field">
            <label htmlFor="bp">Buscar paciente</label>
            <div className="search">
              <Icon name="search" size={18} />
              <input
                id="bp"
                placeholder="Nome, telefone ou e-mail"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>

          {found.map((p) => (
            <button
              type="button"
              key={p.id}
              className="option"
              onClick={() => {
                setSel(p);
                setQ('');
              }}
            >
              <span className="avatar">{p.nome}</span>
              <span>
                <b>{p.nome}</b>
                <small>{p.telefone || p.email}</small>
              </span>
            </button>
          ))}

          {q.trim() && !found.length && (
            <p className="muted small">
              Nenhum paciente encontrado. Clique em <b>+ Novo paciente</b> acima para cadastrar.
            </p>
          )}
        </>
      ) : (
        <div className="card" style={{ padding: '1rem', marginBottom: '1rem', background: 'var(--bg-soft, #f8fafc)' }}>
          <p className="small muted" style={{ marginTop: 0 }}>
            Cadastro rápido para atendimento por telefone/balcão:
          </p>
          <div className="field">
            <label htmlFor="np-nome">Nome completo *</label>
            <input
              id="np-nome"
              placeholder="Ex: Maria Oliveira"
              value={novo.nome}
              onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="np-tel">Telefone *</label>
            <input
              id="np-tel"
              inputMode="tel"
              placeholder="(38) 9 9999-9999"
              value={novo.telefone}
              onChange={(e) => setNovo({ ...novo, telefone: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="np-email">E-mail *</label>
            <input
              id="np-email"
              type="email"
              placeholder="paciente@email.com"
              value={novo.email}
              onChange={(e) => setNovo({ ...novo, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="np-senha">Senha provisória * (mín. 6 caracteres)</label>
            <input
              id="np-senha"
              type="text"
              placeholder="Ex: 123456"
              value={novo.senha}
              onChange={(e) => setNovo({ ...novo, senha: e.target.value })}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={salvandoPaciente}
            onClick={criarPacienteRapido}
          >
            {salvandoPaciente ? 'Cadastrando...' : 'Salvar e selecionar paciente'}
          </button>
        </div>
      )}

      {sel && (
        <div className="selected-patient">
          <span className="avatar">{sel.nome}</span>
          <span>
            <b>{sel.nome}</b>
            <small>{sel.telefone || sel.email}</small>
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="page">
      <h1 className="page-title">Agendar para paciente</h1>
      <p className="muted">Use quando o paciente ligar para a clínica.</p>
      <BookingFlow
        leftTop={picker}
        canConfirm={!!sel}
        summaryExtra={
          <p>
            <Icon name="user" size={18} /> Paciente: {sel?.nome ?? 'Ainda não escolhido'}
          </p>
        }
        onConfirm={async (slot) => {
          await api.adminCriarConsulta({ pacienteId: sel.id, disponibilidadeId: slot.id });
          toast.success(`Consulta agendada para ${sel.nome}.`);
          nav('/admin/consultas');
        }}
      />
    </div>
  );
}
