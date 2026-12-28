import React from 'react';

export interface StaffPerformanceMetrics {
  totalResolved: number;
  totalCompletedServices: number;
  slaCompliancePct: number;
  avgResolutionHours: number;
  avgCitizenRating: number; // 0 to 5
  categoryBreakdown: Array<{ category: string; resolved: number; pending: number }>;
}

export interface StaffPerformanceOverviewPageProps {
  metrics: StaffPerformanceMetrics;
  periodLabel?: string;
  language?: 'en' | 'te';
}

export function StaffPerformanceOverviewPage({
  metrics,
  periodLabel = 'Last 30 days',
  language = 'en',
}: StaffPerformanceOverviewPageProps) {
  const isTe = language === 'te';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ fontSize: 13, color: '#64748b' }}>
        {isTe ? 'కాల వ్యవధి' : 'Period'}: <strong>{periodLabel}</strong>
      </div>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 14,
        }}
      >
        <MetricCard label={isTe ? 'పరిష్కరించిన ఫిర్యాదులు' : 'Complaints Resolved'} value={String(metrics.totalResolved)} />
        <MetricCard label={isTe ? 'పూర్తి చేసిన సేవలు' : 'Services Completed'} value={String(metrics.totalCompletedServices)} />
        <MetricCard label={isTe ? 'SLA పాటింపు' : 'SLA Compliance'} value={`${metrics.slaCompliancePct.toFixed(1)}%`} />
        <MetricCard label={isTe ? 'సగటు సమయం' : 'Avg Resolution Time'} value={`${metrics.avgResolutionHours.toFixed(1)}h`} />
        <MetricCard label={isTe ? 'పౌరుల రేటింగ్' : 'Avg Citizen Rating'} value={`${metrics.avgCitizenRating.toFixed(1)} / 5`} />
      </section>

      <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
        <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>
          {isTe ? 'వర్గం వారీగా పనితీరు' : 'Category Breakdown'}
        </h2>
        {metrics.categoryBreakdown.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No breakdown data available.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {metrics.categoryBreakdown.map((row) => {
              const total = row.resolved + row.pending;
              const pct = total > 0 ? Math.round((row.resolved / total) * 100) : 0;
              return (
                <div key={row.category} style={{ fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong>{row.category}</strong>
                    <span style={{ color: '#64748b' }}>
                      {row.resolved} resolved · {row.pending} pending ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: 8, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#16a34a' }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a' }}>{value}</div>
    </div>
  );
}
