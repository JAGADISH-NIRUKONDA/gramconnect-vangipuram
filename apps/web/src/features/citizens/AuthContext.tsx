import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { ApiError, apiRequest } from '../../lib/api';
import './auth.css';

type Session = { token: string; expiresAt: string };
export type CitizenProfile = { role: string; residentId: string; fullName: string; householdId: string };
type Auth = {
  session: Session | null;
  message: string;
  login: (username: string, password: string) => Promise<void>;
  logout: (reason?: string) => void;
};

const AuthContext = createContext<Auth | null>(null);
const expired = 'Your session has expired. Please sign in again.';
const headers = (session: Session) => ({ Authorization: `Bearer ${session.token}` });

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('Missing AuthProvider');
  return auth;
}

export function AuthProvider() {
  const [session, setSession] = useState<Session | null>(null);
  const [message, setMessage] = useState('');

  async function login(username: string, password: string) {
    const { data } = await apiRequest<{ data: Session }>('citizen/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!data?.token || !(Date.parse(data.expiresAt) > Date.now())) throw new ApiError(401);
    setMessage('');
    setSession(data);
  }

  const logout = useCallback((reason = '') => {
    setSession(null);
    setMessage(reason);
    if (session) {
      void apiRequest<void>('citizen/logout', { method: 'POST', headers: headers(session), keepalive: true })
        .catch(() => setMessage(reason || 'Signed out locally. Server logout could not be confirmed.'));
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      setSession(null);
      setMessage(expired);
    }, Date.parse(session.expiresAt) - Date.now());
    return () => window.clearTimeout(timer);
  }, [session]);

  return (
    <AuthContext.Provider value={{ session, message, login, logout }}>
      <Outlet />
    </AuthContext.Provider>
  );
}

export function ProtectedRoute() {
  const { session, logout } = useAuth();
  const [verified, setVerified] = useState<{ session: Session; profile: CitizenProfile } | null>(null);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    async function check(current: Session) {
      try {
        const { data } = await apiRequest<{ data: CitizenProfile }>('citizen/me', {
          headers: headers(current), signal: controller.signal, cache: 'no-store',
        });
        if (controller.signal.aborted) return;
        if (data?.role !== 'VILLAGER') return logout('Citizen access is required.');
        setVerified({ session: current, profile: data });
      } catch (error) {
        if (controller.signal.aborted) return;
        logout(error instanceof ApiError && error.status === 401 ? expired :
          'Citizen access could not be verified. Please sign in again.');
      }
    }
    void check(session);
    const recheck = () => void check(session);
    window.addEventListener('focus', recheck);
    return () => {
      controller.abort();
      window.removeEventListener('focus', recheck);
    };
  }, [session, logout]);

  if (!session) return <Navigate to="/login" replace />;
  if (verified?.session !== session) return <p role="status">Checking citizen access…</p>;
  return <Outlet context={verified.profile} />;
}
