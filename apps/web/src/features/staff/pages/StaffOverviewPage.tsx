import React from 'react';

export interface StaffOverviewStats {
  assignedComplaints: number;
  escalatedComplaints: number;
  pendingServiceRequests: number;
  resolvedToday: number;
  activeFieldVisits: number;
}

export interface StaffRecentActivity {
  id: string;
  title: string;
  referenceNumber: string;
  type: 'COMPLAINT' | 'SERVICE_REQUEST' | 'NOTICE';
  timestamp: string;
}

export interface StaffOverviewPageProps {
  stats: StaffOverviewStats;
  activities: StaffRecentActivity[];
  language?: 'en' | 'te';
  onOpenComplaints?: () => void;
  onOpenServices?: () => void;
  onOpenFieldVisits?: () => void;
}

interface KpiProps {
  label: string;
  value: number;
  accent: string;
}

function KpiCard({ label, value, accent }: KpiProps) {
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderTop: `3px solid ${accent}`,
        borderRadius: 10,
        padding: 16,
      }}
    >
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#0f172a' }}>{value}</div>
    </div>
  );
}

export function StaffOverviewPage({
  stats,
  activities,
  language = 'en',
  onOpenComplaints,
  onOpenServices,
  onOpenFieldVisits,
}: StaffOverviewPageProps) {
  const isTe = language === 'te';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section
        aria-label="Key metrics"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
        }}
      >
        <KpiCard
          label={isTe ? 'కేటాయించిన ఫిర్యాదులు' : 'Assigned Complaints'}
          value={stats.assignedComplaints}
          accent="#2563eb"
        />
        <KpiCard
          label={isTe ? 'ఎస్కలేటెడ్ ఫిర్యాదులు' : 'Escalated'}
          value={stats.escalatedComplaints}
          accent="#dc2626"
        />
        <KpiCard
          label={isTe ? 'పెండింగ్ సేవలు' : 'Pending Services'}
          value={stats.pendingServiceRequests}
          accent="#d97706"
        />
        <KpiCard
          label={isTe ? 'ఈరోజు పరిష్కరించినవి' : 'Resolved Today'}
          value={stats.resolvedToday}
          accent="#16a34a"
        />
        <KpiCard
          label={isTe ? 'క్షేత్ర సందర్శనలు' : 'Active Field Visits'}
          value={stats.activeFieldVisits}
          accent="#0891b2"
        />
      </section>

      <section
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <button type="button" onClick={onOpenComplaints} style={quickBtnStyle}>
          {isTe ? 'ఫిర్యాదులు చూడండి' : 'View Complaints'}
        </button>
        <button type="button" onClick={onOpenServices} style={quickBtnStyle}>
          {isTe ? 'సేవా అభ్యర్థనలు' : 'Review Services'}
        </button>
        <button type="button" onClick={onOpenFieldVisits} style={quickBtnStyle}>
          {isTe ? 'క్షేత్ర నివేదికలు' : 'Log Field Visit'}
        </button>
      </section>

      <section
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: 16,
        }}
      >
        <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>
          {isTe ? 'ఇటీవలి కార్యకలాపాలు' : 'Recent Activity'}
        </h2>
        {activities.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
            {isTe ? 'ఇటీవలి కార్యకలాపాలు లేవు.' : 'No recent activity.'}
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {activities.map((a) => (
              <li
                key={a.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid #f1f5f9',
                  fontSize: 13,
                }}
              >
                <div>
                  <strong style={{ color: '#0f172a' }}>{a.title}</strong>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {a.referenceNumber} · {a.type}
                  </div>
                </div>
                <span style={{ fontSize: 12, color: '#64748b' }}>{a.timestamp}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const quickBtnStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
};
