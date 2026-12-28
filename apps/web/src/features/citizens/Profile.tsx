import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth, type CitizenProfile } from './AuthContext';
import './dashboard.css';

type Details = CitizenProfile & {
  dateOfBirth: string;
  household: { householdNumber: string; ward: { wardNumber: number; name: string } };
};

export function Profile() {
  const { residentId, householdId } = useOutletContext<CitizenProfile>();
  const { session, logout } = useAuth();
  const [profile, setProfile] = useState<Details | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    setProfile(undefined);
    apiRequest<{ data: Details }>('citizen/me?include=profile', {
      headers: { Authorization: `Bearer ${session.token}` },
      signal: controller.signal,
      cache: 'no-store',
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (data?.role !== 'VILLAGER' || !residentId || data.residentId !== residentId) {
        return logout('Citizen access could not be verified.');
      }
      setProfile(data.householdId === householdId && data.household?.ward &&
        Number.isFinite(Date.parse(data.dateOfBirth)) ? data : null);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        logout('Please sign in again to view your profile.');
      } else {
        setProfile(null);
      }
    });
    return () => controller.abort();
  }, [session, residentId, householdId, logout, attempt]);

  return (
    <div className="citizen-content">
      <section className="citizen-panel">
        <span className="eyebrow">Citizen dashboard</span>
        <h1>My profile</h1>
        <Link to="/citizen">← Back to dashboard</Link>
        <div className="citizen-actions">
          <button type="button" onClick={() => logout()}>Sign out</button>
        </div>
      </section>
      <section className="citizen-panel" aria-live="polite">
        <h2>Personal details</h2>
        {profile === null ? (
          <>
            <p role="alert">Your profile could not be loaded.</p>
            <div className="citizen-actions">
              <button type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button>
            </div>
          </>
        ) : !profile || profile.residentId !== residentId || profile.householdId !== householdId ? (
          <p role="status">Loading profile…</p>
        ) : (
          <dl>
            <div><dt>Full name</dt><dd>{profile.fullName}</dd></div>
            <div><dt>Date of birth</dt><dd>
              <time dateTime={profile.dateOfBirth.slice(0, 10)}>
                {new Date(profile.dateOfBirth).toLocaleDateString('en-IN', { dateStyle: 'long', timeZone: 'UTC' })}
              </time>
            </dd></div>
            <div><dt>Household number</dt><dd>{profile.household.householdNumber}</dd></div>
            <div><dt>Ward {profile.household.ward.wardNumber}</dt><dd>{profile.household.ward.name}</dd></div>
          </dl>
        )}
      </section>
    </div>
  );
}
