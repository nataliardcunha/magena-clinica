import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// role: 'PACIENTE' ou 'ADMIN'. Sem login vai para /login; perfil errado volta para o início.
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (role && user.tipo !== role) return <Navigate to={user.tipo === 'ADMIN' ? '/admin/consultas' : '/'} replace />;
  return children;
}
