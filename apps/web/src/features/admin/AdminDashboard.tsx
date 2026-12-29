import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, apiRequest } from '../../lib/api';

interface AdminStats {
  totalCitizens: number;
  activeCitizens: number;
  inactiveCitizens: number;
  verifiedCitizens: number;
  pendingCitizens: number;
  totalHouseholds: number;
  totalWards: number;
  totalResidents: number;
}

interface CitizenItem {
  id: string;
  username: string;
  isActive: boolean;
  verifiedAt: string | null;
  createdAt: string;
  resident: { fullName: string; householdId: string };
}

interface RoleItem {
  key: string;
  displayName: string;
}

interface SessionItem {
  createdAt: string;
  expiresAt: string;
  status: 'active' | 'expired';
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const TOKEN_KEY = 'gc_admin_token';

export function AdminDashboard() {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [citizens, setCitizens] = useState<CitizenItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'active' | 'inactive'>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dataError, setDataError] = useState<string | null>(null);

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : undefined;

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setDataError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const [statsRes, citizensRes, rolesRes, sessionsRes] = await Promise.all([
        apiRequest<ApiEnvelope<AdminStats>>('admin/stats', { headers: authHeaders }),
        apiRequest<ApiEnvelope<{ items: CitizenItem[]; pagination: { totalPages: number } }>>(
          `admin/citizens?${params.toString()}`,
          { headers: authHeaders },
        ),
        apiRequest<ApiEnvelope<RoleItem[]>>('admin/roles', { headers: authHeaders }),
        apiRequest<ApiEnvelope<SessionItem[]>>('admin/sessions', { headers: authHeaders }),
      ]);
      setStats(statsRes.data);
      setCitizens(citizensRes.data.items);
      setTotalPages(Math.max(1, citizensRes.data.pagination.totalPages));
      setRoles(rolesRes.data);
      setSessions(sessionsRes.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
      } else {
        setDataError('Unable to load administrator dashboard data.');
      }
    }
  }, [token, page, search, statusFilter]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiRequest<ApiEnvelope<{ token: string }>>('admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      sessionStorage.setItem(TOKEN_KEY, res.data.token);
      setToken(res.data.token);
      setPassword('');
    } catch {
      setAuthError('Invalid administrator credentials.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    if (token) {
      await apiRequest<void>('admin/logout', { method: 'POST', headers: authHeaders }).catch(() => undefined);
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }

  async function toggleCitizenStatus(id: string, currentlyActive: boolean) {
    const action = currentlyActive ? 'deactivate' : 'activate';
    await apiRequest(`admin/citizens/${id}/${action}`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    await loadDashboard();
  }

  if (!token) {
    return (
      <section className="citizen-auth">
        <div className="card">
          <span className="eyebrow">Super Admin Portal</span>
          <h1>Administrator Sign In</h1>
          <p>Sign in with your Super Admin credentials to manage Vangipuram Panchayat records.</p>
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
            {authError && <p role="alert" className="error-text">{authError}</p>}
            <button type="submit" disabled={authLoading}>
              {authLoading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-dashboard">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <span className="eyebrow">Super Admin</span>
          <h1>Panchayat Administration Overview</h1>
        </div>
        <button type="button" onClick={handleLogout}>Sign out</button>
      </div>

      {dataError && <p role="alert">{dataError}</p>}

      {stats && (
        <div className="visitor-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="card"><h3>Total Citizens</h3><p>{stats.totalCitizens} ({stats.activeCitizens} active)</p></div>
          <div className="card"><h3>Households</h3><p>{stats.totalHouseholds}</p></div>
          <div className="card"><h3>Wards</h3><p>{stats.totalWards}</p></div>
          <div className="card"><h3>Residents</h3><p>{stats.totalResidents}</p></div>
        </div>
      )}

      <div className="card">
        <h2>Citizen Accounts</h2>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <input
            type="search"
            placeholder="Search username or resident name"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            aria-label="Search citizen accounts"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as '' | 'active' | 'inactive'); setPage(1); }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {citizens.length === 0 ? (
          <p>No citizen accounts match the current filter.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th align="left">Username</th>
                <th align="left">Resident</th>
                <th align="left">Status</th>
                <th align="left">Action</th>
              </tr>
            </thead>
            <tbody>
              {citizens.map((c) => (
                <tr key={c.id}>
                  <td>{c.username}</td>
                  <td>{c.resident.fullName}</td>
                  <td>{c.isActive ? 'Active' : 'Inactive'}</td>
                  <td>
                    <button type="button" onClick={() => void toggleCitizenStatus(c.id, c.isActive)}>
                      {c.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>

      <div className="visitor-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <h3>Role Catalog ({roles.length})</h3>
          <ul>
            {roles.map((r) => (
              <li key={r.key}>{r.displayName} (<code>{r.key}</code>)</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Admin Sessions ({sessions.length})</h3>
          <ul>
            {sessions.slice(0, 5).map((s, idx) => (
              <li key={idx}>{s.status} — expires {new Date(s.expiresAt).toLocaleString()}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
