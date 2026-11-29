import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { IMAGES } from '../config/images.js';
import Icon from '../components/Icon.jsx';

// O back só recebe nome, email, senha e telefone (POST /auth/register).
export default function Register() {
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ nome: '', telefone: '', email: '', senha: '', aceite: false });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (f.senha.length < 6) return toast.error('A senha precisa ter pelo menos 6 caracteres.');
    setLoading(true);
    try {
      await api.register({ nome: f.nome.trim(), email: f.email.trim(), senha: f.senha, telefone: f.telefone });
      toast.success('Cadastro realizado! Agora você já pode entrar e agendar consultas.');
      nav('/login');
    } catch (err) { toast.error(err.message); } finally { setLoading(false); }
  }

  return (
    <div className="page auth">
      <div className="auth-side">
        <Link to="/login" className="back-link">← Voltar ao login</Link>
        <h1>Vamos cuidar da sua saúde juntos!</h1>
        <p className="lead">Crie sua conta e tenha acesso a todas as funcionalidades.</p>
        <ul className="perks"><li><Icon name="calendar" /> Agendamento 24 horas</li><li><Icon name="check" /> Acompanhe suas consultas</li><li><Icon name="user" /> Dados em segurança</li></ul>
        <img src={IMAGES.register} alt="Proteção de dados do paciente" />
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>Cadastro do paciente</h2><p className="muted">Preencha os dados abaixo para criar sua conta.</p>
        <div className="field"><label htmlFor="nome">Nome completo *</label><input id="nome" required placeholder="Digite seu nome completo" value={f.nome} onChange={set('nome')} /></div>
        <div className="field"><label htmlFor="tel">Telefone *</label><input id="tel" required inputMode="tel" placeholder="(DD) 9 9999-9999" value={f.telefone} onChange={set('telefone')} /></div>
        <div className="field"><label htmlFor="em">E-mail *</label><input id="em" type="email" required placeholder="seu@email.com" value={f.email} onChange={set('email')} /></div>
        <div className="field"><label htmlFor="sn">Senha *</label><input id="sn" type="password" required minLength={6} placeholder="Crie uma senha (mínimo 6 caracteres)" value={f.senha} onChange={set('senha')} /></div>
        <label className="check"><input type="checkbox" required checked={f.aceite} onChange={set('aceite')} /> Li e aceito a Política de Privacidade e LGPD. Autorizo o uso dos meus dados para fins de atendimento e comunicação da clínica.</label>
        <button className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Cadastrando...' : 'Cadastrar'}</button>
        <p className="center muted">Já tenho conta. <Link to="/login" className="link">Fazer login</Link></p>
      </form>
    </div>
  );
}
