import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { IMAGES } from '../config/images.js';
import { Logo } from '../components/Header.jsx';

// Login único: o back diz se é PACIENTE ou ADMIN e a tela redireciona.
export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.tipo === 'ADMIN' ? '/admin/consultas' : '/'} replace />;

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email.trim(), senha);
      nav(u.tipo === 'ADMIN' ? '/admin/consultas' : loc.state?.from ?? '/', { replace: true });
    } catch (err) { toast.error(err.message); } finally { setLoading(false); }
  }

  return (
    <div className="page auth">
      <div className="auth-side">
        <Link to="/" className="back-link">← Voltar ao início</Link>
        <Logo />
        <h1>Sua saúde em boas mãos.</h1>
        <p className="lead">Acesse sua conta e tenha uma experiência ainda mais completa, com agendamentos e histórico. A equipe da clínica também entra por aqui.</p>
        <img src={IMAGES.login} alt="Calendário de consultas" />
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>Entrar</h2><p className="muted">Digite seu e-mail e senha para acessar.</p>
        <div className="field"><label htmlFor="email">E-mail</label><input id="email" type="email" required autoComplete="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="senha">Senha</label><input id="senha" type="password" required autoComplete="current-password" placeholder="Digite sua senha" value={senha} onChange={(e) => setSenha(e.target.value)} /></div>
        <button className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        <p className="center muted">Ainda não tem conta? <Link to="/cadastro" className="link">Criar conta</Link></p>
        {import.meta.env.DEV && <p className="dev-hint">Teste: secretaria1@clinica.com / 123456 (no modo mock, paciente@email.com / 123456)</p>}
      </form>
    </div>
  );
}
