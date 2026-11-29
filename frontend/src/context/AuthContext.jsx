import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const read = () => {
  try { return JSON.parse(localStorage.getItem('usuario')); } catch { return null; }
};

// Guarda o token JWT e o usuário (id, nome, email, tipo: PACIENTE ou ADMIN) no localStorage
export function AuthProvider({ children }) {
  const [user, setUser] = useState(read);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUser(null);
  }, []);

  const login = useCallback(async (email, senha) => {
    const data = await api.login({ email, senha });
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    setUser(data.usuario);
    return data.usuario;
  }, []);

  useEffect(() => {
    window.addEventListener('auth:expired', logout); // token vencido (24h)
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const value = useMemo(() => ({ user, login, logout, isAdmin: user?.tipo === 'ADMIN' }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
