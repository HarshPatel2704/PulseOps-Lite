import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('pulseops_user');
    const token = localStorage.getItem('pulseops_token');
    if (stored && token) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('pulseops_user');
        localStorage.removeItem('pulseops_token');
      }
    }
    setLoading(false);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('pulseops_token');
    localStorage.removeItem('pulseops_user');
    setUser(null);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: u } = res.data.data;
    localStorage.setItem('pulseops_token', token);
    localStorage.setItem('pulseops_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    return res.data;
  };

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('pulseops:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('pulseops:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const logout = clearSession;

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
