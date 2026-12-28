import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import { ApiError, apiRequest } from '../../lib/api';
import { useAuth, type CitizenProfile } from './AuthContext';
import './dashboard.css';

type Household = {
  id: string;
  householdNumber: string;
  address: string;
  ward: { wardNumber: number; name: string };
};

function HouseholdCard({ id }: { id: string }) {
  const { session, logout } = useAuth();
  const [home, setHome] = useState<Household | null>();

  useEffect(() => {
    if (!session || !id) return;
    const controller = new AbortController();
    apiRequest<{ data: Household }>(`households/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: 'no-store',
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setHome(data?.id === id ? data : null);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session has expired. Please sign in again.');
      } else {
        setHome(null);
      }
    });
    return () => controller.abort();
  }, [id, session, logout]);

  return (
    <section className="citizen-panel" id="household">
      <h2>My household</h2>
      {home ? (
        <dl>
          <div><dt>Household number</dt><dd>{home.householdNumber}</dd></div>
          <div><dt>Ward {home.ward.wardNumber}</dt><dd>{home.ward.name}</dd></div>
          <div><dt>Address</dt><dd>{home.address}</dd></div>
        </dl>
      ) : (
        <p role="status">{home === undefined && id ? 'Loading household…' : 'Household information is unavailable.'}</p>
      )}
    </section>
  );
}

export function Citizen() {
  const { fullName, householdId } = useOutletContext<CitizenProfile>();
  const { logout } = useAuth();
  return (
    <div className="citizen-dashboard">
      <aside className="citizen-panel">
        <span className="citizen-avatar" aria-hidden="true">{fullName.slice(0, 1).toUpperCase()}</span>
        <strong>{fullName}</strong>
        <p>Verified citizen · Vangipuram</p>
        <nav aria-label="Citizen dashboard">
          <a href="#overview">Overview</a>
          <Link to="/citizen/profile">My profile</Link>
          <a href="#household">My household</a>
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
        <HouseholdCard key={householdId} id={householdId} />
        <section className="citizen-panel" id="services">
          <h2>Citizen services</h2>
          <Link to="/notices">Village notices <span aria-hidden="true">→</span></Link>
          <Link to="/projects">Development projects <span aria-hidden="true">→</span></Link>
        </section>
        <section className="citizen-panel" id="notifications">
          <h2>Notifications</h2>
          <p>No personal notifications to display.</p>
        </section>
      </div>
    </div>
  );
}
