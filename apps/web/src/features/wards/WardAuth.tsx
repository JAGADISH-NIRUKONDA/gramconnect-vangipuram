import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, apiRequest } from '../../lib/api';

interface WardMemberProfile {
  id: string;
  username: string;
  fullName: string;
  wardNumber: number;
  role: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const WARD_TOKEN_KEY = 'gc_ward_token';

export function WardProtected({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(WARD_TOKEN_KEY));
  const [profile, setProfile] = useState<WardMemberProfile | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const verifySession = useCallback(async () => {
    if (!token) {
      setProfile(null);
      return;
    }
    try {
      const res = await apiRequest<ApiEnvelope<WardMemberProfile>>('ward-member/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(res.data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        sessionStorage.removeItem(WARD_TOKEN_KEY);
        setToken(null);
        setProfile(null);
      }
    }
  }, [token]);

  useEffect(() => {
    void verifySession();
  }, [verifySession]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<ApiEnvelope<{ token: string }>>('ward-member/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      sessionStorage.setItem(WARD_TOKEN_KEY, res.data.token);
      setToken(res.data.token);
      setPassword('');
    } catch {
      setError('Invalid ward member credentials.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (token) {
      await apiRequest<void>('ward-member/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
      sessionStorage.removeItem(WARD_TOKEN_KEY);
      setToken(null);
      setProfile(null);
    }
  }

  if (!token || !profile) {
    return (
      <section className="citizen-auth">
        <div className="card">
          <span className="eyebrow">Ward Member Portal</span>
          <h1>Ward Member Sign In</h1>
          <p>Sign in with your Ward Member credentials to view your assigned ward.</p>
          <form onSubmit={handleLogin} className="auth-form">
            <label>
              Username
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </label>
            {error && <p role="alert" className="error-text">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <span>Signed in as <strong>{profile.fullName}</strong> — Ward {profile.wardNumber}</span>
        <button type="button" onClick={handleLogout}>Sign out</button>
      </div>
      {children}
    </div>
  );
}
