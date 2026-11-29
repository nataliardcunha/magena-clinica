import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CLINIC } from '../config/clinic.js';
import Icon from './Icon.jsx';

export const Logo = () => (
  <span className="brand">
    <span className="brand-mark"><svg viewBox="0 0 64 64" width="26" height="26"><path d="M26 10h12v16h16v12H38v16H26V38H10V26h16z" fill="#1f6fdc" /></svg></span>
    <span className="brand-text"><b>{CLINIC.name}</b><small>{CLINIC.tagline}</small></span>
  </span>
);

// O menu muda conforme o perfil: visitante, paciente (PACIENTE) ou secretaria (ADMIN)
export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const link = ({ isActive }) => (isActive ? 'active' : '');

  function sair() {
    logout();
    close();
    nav('/');
    toast.success('Você saiu da sua conta. Até logo!');
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" onClick={close} aria-label="Ir para o início"><Logo /></Link>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Abrir menu"><Icon name={open ? 'x' : 'menu'} size={26} /></button>
        <nav className={`nav ${open ? 'open' : ''}`} onClick={close}>
          <NavLink to="/" end className={link}>Início</NavLink>
          {!user && <><Link to="/#especialidades">Especialidades</Link><Link to="/#equipe">Médicos</Link><Link to="/#contato">Contato</Link></>}
          {user && !isAdmin && <><NavLink to="/agendar" className={link}>Agendar</NavLink><NavLink to="/minhas-consultas" className={link}>Minhas consultas</NavLink></>}
          {isAdmin && <><NavLink to="/admin/consultas" className={link}>Consultas</NavLink><NavLink to="/admin/disponibilidade" className={link}>Disponibilidade</NavLink><NavLink to="/admin/equipe" className={link}>Médicos e funcionários</NavLink></>}
          <div className="nav-user">
            {!user ? (
              <><Link to="/login" className="btn btn-ghost">Entrar</Link><Link to="/cadastro" className="btn btn-white">Cadastrar-se</Link></>
            ) : (
              <><span className="avatar-chip"><span className="avatar">{user.nome?.[0]}</span>{isAdmin ? 'Secretaria' : user.nome?.split(' ')[0]}</span><button className="btn btn-ghost" onClick={sair}>Sair</button></>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
