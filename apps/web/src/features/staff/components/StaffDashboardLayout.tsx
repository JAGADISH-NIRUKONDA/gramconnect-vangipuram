import React, { type ReactNode } from 'react';
import {
  STAFF_NAV_ITEMS,
  type StaffProfile,
  type StaffRouteKey,
} from '../types/staff.types';

export interface StaffDashboardLayoutProps {
  activeRoute: StaffRouteKey;
  onNavigate?: (path: string, key: StaffRouteKey) => void;
  staff: StaffProfile;
  unreadNotifications?: number;
  language?: 'en' | 'te';
  onToggleLanguage?: () => void;
  pageTitle?: string;
  children: ReactNode;
}

export function StaffDashboardLayout({
  activeRoute,
  onNavigate,
  staff,
  unreadNotifications = 0,
  language = 'en',
  onToggleLanguage,
  pageTitle,
  children,
}: StaffDashboardLayoutProps) {
  const isTe = language === 'te';

  return (
    <div
      className="gc-staff-shell"
      style={{ display: 'flex', minHeight: '100vh', background: '#f8fafc', color: '#0f172a' }}
    >
      <aside
        className="gc-staff-sidebar"
        style={{
          width: 248,
          background: '#0f172a',
          color: '#e2e8f0',
          padding: '20px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ padding: '0 8px' }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: '#ffffff' }}>
            GramConnect
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            {isTe ? 'వంగిపురం సిబ్బంది పోర్టల్' : 'Vangipuram Staff Portal'}
          </div>
        </div>

        <nav aria-label="Staff navigation" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {STAFF_NAV_ITEMS.map((item) => {
            const active = item.key === activeRoute;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate?.(item.path, item.key)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  background: active ? '#1e293b' : 'transparent',
                  color: active ? '#38bdf8' : '#cbd5e1',
                }}
              >
                {isTe ? item.labelTe : item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', padding: '12px 8px', borderTop: '1px solid #1e293b', fontSize: 12 }}>
          <div style={{ fontWeight: 600, color: '#f8fafc' }}>{staff.name}</div>
          <div style={{ color: '#94a3b8' }}>{staff.role}</div>
          {staff.wardNumbers.length > 0 && (
            <div style={{ color: '#64748b', marginTop: 2 }}>
              Wards: {staff.wardNumbers.join(', ')}
            </div>
          )}
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header
          className="gc-staff-header"
          style={{
            height: 60,
            padding: '0 24px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
            {pageTitle ?? (isTe ? 'సిబ్బంది డాష్‌బోర్డ్' : 'Staff Dashboard')}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {onToggleLanguage && (
              <button
                type="button"
                onClick={onToggleLanguage}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                  fontSize: 12,
                }}
              >
                {isTe ? 'English' : 'తెలుగు'}
              </button>
            )}
            <span
              aria-label={`${unreadNotifications} unread notifications`}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: unreadNotifications > 0 ? '#fee2e2' : '#f1f5f9',
                color: unreadNotifications > 0 ? '#b91c1c' : '#475569',
              }}
            >
              {isTe ? 'నోటిఫికేషన్లు' : 'Alerts'}: {unreadNotifications}
            </span>
          </div>
        </header>

        <main style={{ padding: 24, flex: 1 }}>{children}</main>
      </div>
    </div>
  );
}
