import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import { ApiError } from '../../lib/api';
import { useAuth } from './AuthContext';

export function Login() {
  const { session, message, login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (session) return <Navigate to="/citizen" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await login(String(fields.get('username')).trim(), String(fields.get('password')));
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      if (status === 429) setError('Too many attempts. Please try again later.');
      else if ([400, 401, 403].includes(status)) setError('Sign-in failed. Check your username and password.');
      else setError('Unable to reach the sign-in service. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="intro">
        <span className="eyebrow">GramConnect · Vangipuram</span>
        <h1>Citizen sign-in</h1>
        <form className="citizen-login" method="post" onSubmit={submit}>
          <label>Username<input name="username" autoComplete="username" required maxLength={128} /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
          {!busy && (error || message) && <p role="alert">{error || message}</p>}
          <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </Card>
  );
}
