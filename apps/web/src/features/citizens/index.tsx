import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import { ApiError, apiRequest } from '../../lib/api';
import { useAuth, type CitizenProfile } from './AuthContext';
import './dashboard.css';

type Household = {
  id: string;
  householdNumber: string;
  headName: string;
  address: string;
  ward: { wardNumber: number; name: string };
};

type Member = { id: string; fullName: string; relationshipToHead: string };

function HouseholdCard({ id, detailed = false }: { id: string; detailed?: boolean }) {
  const { session, logout } = useAuth();
  const [home, setHome] = useState<Household | null>();
  const [members, setMembers] = useState<Member[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!session || !id) return;
    const controller = new AbortController();
    const path = `households/${encodeURIComponent(id)}`;
    const options: RequestInit = {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: 'no-store',
      signal: controller.signal,
    };
    setHome(undefined);
    Promise.all([
      apiRequest<{ data: Household }>(path, options),
      detailed ? apiRequest<{ data: Member[] }>(`${path}/members`, options) : null,
    ]).then(([{ data }, list]) => {
      if (controller.signal.aborted) return;
      if (data?.id !== id || (detailed && !Array.isArray(list?.data))) return setHome(null);
      setMembers(list?.data ?? []);
      setHome(data);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session has expired. Please sign in again.');
      } else {
        setHome(null);
      }
    });
    return () => controller.abort();
  }, [id, session, logout, detailed, attempt]);

  return (
    <section className="citizen-panel" id="household">
      <h2>{detailed ? 'Household details' : 'My household'}</h2>
      {home ? (
        <dl>
          <div><dt>Household number</dt><dd>{home.householdNumber}</dd></div>
          {detailed && <div><dt>Head of household</dt><dd>{home.headName}</dd></div>}
          <div><dt>Ward {home.ward.wardNumber}</dt><dd>{home.ward.name}</dd></div>
          <div><dt>Address</dt><dd>{home.address}</dd></div>
        </dl>
      ) : (
        <p role="status">{home === undefined && id ? 'Loading household…' : 'Household information is unavailable.'}</p>
      )}
      {detailed && home && (
        <>
          <h3>Household members</h3>
          {members.length ? (
            <dl>
              {members.map(member => (
                <div key={member.id}>
                  <dt>{member.relationshipToHead}</dt>
                  <dd>{member.fullName}</dd>
                </div>
              ))}
            </dl>
          ) : <p>No household members listed.</p>}
        </>
      )}
      {detailed && home === null && (
        <div className="citizen-actions">
          <button type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button>
        </div>
      )}
    </section>
  );
}

export function HouseholdPage() {
  const { householdId } = useOutletContext<CitizenProfile>();
  const { logout } = useAuth();
  return (
    <div className="citizen-content">
      <section className="citizen-panel">
        <span className="eyebrow">Citizen dashboard</span>
        <h1>My household</h1>
        <Link to="/citizen">← Back to dashboard</Link>
        <div className="citizen-actions">
          <button type="button" onClick={() => logout()}>Sign out</button>
        </div>
      </section>
      <HouseholdCard key={householdId} id={householdId} detailed />
    </div>
  );
}

function DashboardStatistics({ householdId, unread }: { householdId: string; unread?: number }) {
  const { session, logout } = useAuth();
  const [count, setCount] = useState<number | null>();

  useEffect(() => {
    if (!session || !householdId) return;
    const controller = new AbortController();
    apiRequest<{ data: Member[] }>(`households/${encodeURIComponent(householdId)}/members`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: 'no-store',
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setCount(Array.isArray(data) ? data.length : null);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session has expired. Please sign in again.');
      } else {
        setCount(null);
      }
    });
    return () => controller.abort();
  }, [householdId, session, logout]);

  return (
    <dl className="citizen-stats" aria-label="Dashboard summary">
      <div className="citizen-panel">
        <dt>Household members</dt>
        <dd aria-live="polite">{count === undefined && householdId ? 'Loading…' : count ?? 'Unavailable'}</dd>
      </div>
      {['Submitted service requests', 'Pending complaints'].map(label => (
        <div key={label} className="citizen-panel">
          <dt>{label}</dt>
          <dd>Unavailable</dd>
        </div>
      ))}
      <div className="citizen-panel">
        <dt>Unread notifications</dt>
        <dd>{unread ?? 'Unavailable'}</dd>
      </div>
    </dl>
  );
}

export type CitizenNotification = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};

export function NotificationPanel({ items }: { items?: CitizenNotification[] }) {
  return (
    <section className="citizen-panel" id="notifications" aria-labelledby="notifications-heading">
      <h2 id="notifications-heading">Notifications</h2>
      {!items ? (
        <p role="status">Personal notifications are currently unavailable.</p>
      ) : !items.length ? (
        <p role="status">You have no notifications.</p>
      ) : (
        <ul className="citizen-notifications">
          {items.map(item => (
            <li key={item.id}>
              <h3>{item.title}</h3>
              <span className={item.isRead ? 'read' : 'unread'}>{item.isRead ? 'Read' : 'Unread'}</span>
              <p>{item.message}</p>
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Leave notifications undefined until the authenticated notification API is mounted.
export function Citizen({ notifications }: { notifications?: CitizenNotification[] }) {
  const { fullName, householdId } = useOutletContext<CitizenProfile>();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="citizen-dashboard">
      <aside className="citizen-panel">
        <span className="citizen-avatar" aria-hidden="true">{fullName.slice(0, 1).toUpperCase()}</span>
        <strong>{fullName}</strong>
        <p>Verified citizen · Vangipuram</p>
        <button
          type="button"
          className="citizen-menu"
          aria-controls="citizen-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(open => !open)}
        >
          Menu <span aria-hidden="true">{menuOpen ? '−' : '+'}</span>
        </button>
        <nav id="citizen-navigation" aria-label="Citizen dashboard" onClick={() => setMenuOpen(false)}>
          <a href="#overview">Overview</a>
          <Link to="/citizen/profile">My profile</Link>
          <Link to="/citizen/household">My household</Link>
          <a href="#services">Citizen services</a>
          <a href="#notifications">Notifications</a>
        </nav>
        <div className="citizen-actions">
          <button type="button" onClick={() => logout()}>Sign out</button>
        </div>
      </aside>
      <div className="citizen-content" id="overview">
        <Card>
          <div className="intro">
            <span className="eyebrow">Citizen dashboard</span>
            <h1>Welcome, {fullName}</h1>
          </div>
        </Card>
        <DashboardStatistics key={`stats-${householdId}`} householdId={householdId}
          unread={notifications?.filter(item => !item.isRead).length} />
        <HouseholdCard key={householdId} id={householdId} />
        <section className="citizen-panel" id="services">
          <h2>Citizen services</h2>
          <Link to="/notices">Village notices <span aria-hidden="true">→</span></Link>
          <Link to="/projects">Development projects <span aria-hidden="true">→</span></Link>
        </section>
        <NotificationPanel items={notifications} />
      </div>
    </div>
  );
}
