import { useEffect } from 'react';
import { Link, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Schedule from './pages/Schedule.jsx';
import MyAppointments from './pages/MyAppointments.jsx';
import AdminAppointments from './pages/admin/AdminAppointments.jsx';
import AdminBook from './pages/admin/AdminBook.jsx';
import AdminAvailability from './pages/admin/AdminAvailability.jsx';
import AdminStaff from './pages/admin/AdminStaff.jsx';

function Layout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50);
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <div className="app">
      <div className="bg-deco" aria-hidden="true" />
      <Header />
      <main><Outlet /></main>
      <Footer />
    </div>
  );
}

const NotFound = () => (
  <div className="page center"><h1 className="page-title">Página não encontrada</h1><p className="muted">O endereço que você abriu não existe.</p><Link to="/" className="btn btn-primary">Voltar ao início</Link></div>
);

// Mapa de rotas do site. Para criar uma página nova: crie o arquivo em src/pages e adicione uma <Route> aqui.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Register />} />
        <Route path="/agendar" element={<ProtectedRoute role="PACIENTE"><Schedule /></ProtectedRoute>} />
        <Route path="/minhas-consultas" element={<ProtectedRoute role="PACIENTE"><MyAppointments /></ProtectedRoute>} />
        <Route path="/admin/consultas" element={<ProtectedRoute role="ADMIN"><AdminAppointments /></ProtectedRoute>} />
        <Route path="/admin/agendar" element={<ProtectedRoute role="ADMIN"><AdminBook /></ProtectedRoute>} />
        <Route path="/admin/disponibilidade" element={<ProtectedRoute role="ADMIN"><AdminAvailability /></ProtectedRoute>} />
        <Route path="/admin/equipe" element={<ProtectedRoute role="ADMIN"><AdminStaff /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
