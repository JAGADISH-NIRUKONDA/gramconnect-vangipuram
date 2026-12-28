import React, { useMemo, useState } from 'react';

export interface StaffComplaintItem {
  id: string;
  complaintNumber: string;
  title: string;
  category: string;
  wardNumber: number;
  status: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  createdAt: string;
  slaBreached?: boolean;
}

export interface AssignedComplaintsPageProps {
  complaints: StaffComplaintItem[];
  onSelectComplaint?: (complaint: StaffComplaintItem) => void;
  onEscalate?: (complaintId: string) => void;
  language?: 'en' | 'te';
}

const PRIORITY_COLORS: Record<StaffComplaintItem['priority'], { bg: string; fg: string }> = {
  LOW: { bg: '#f1f5f9', fg: '#475569' },
  MEDIUM: { bg: '#dbeafe', fg: '#1d4ed8' },
  HIGH: { bg: '#fef3c7', fg: '#b45309' },
  CRITICAL: { bg: '#fee2e2', fg: '#b91c1c' },
};

export function AssignedComplaintsPage({
  complaints,
  onSelectComplaint,
  onEscalate,
  language = 'en',
}: AssignedComplaintsPageProps) {
  const isTe = language === 'te';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
      if (q && !`${c.complaintNumber} ${c.title} ${c.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, priorityFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isTe ? 'ఫిర్యాదు సంఖ్య లేదా శీర్షిక...' : 'Search number or title...'}
          style={controlStyle}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={controlStyle}
        >
          <option value="ALL">All Statuses</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="ESCALATED">Escalated</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          style={controlStyle}
        >
          <option value="ALL">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
              <th style={thStyle}>Number</th>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Ward</th>
              <th style={thStyle}>Priority</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                  {isTe ? 'ఫిర్యాదులు కనుగొనబడలేదు.' : 'No complaints match your filters.'}
                </td>
              </tr>
            ) : (
              filtered.map((c) => {
                const pColor = PRIORITY_COLORS[c.priority];
                return (
                  <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}>
                      <strong>{c.complaintNumber}</strong>
                      {c.slaBreached && (
                        <div style={{ fontSize: 11, color: '#b91c1c' }}>SLA Breached</div>
                      )}
                    </td>
                    <td style={tdStyle}>
                      <div>{c.title}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{c.category}</div>
                    </td>
                    <td style={tdStyle}>Ward {c.wardNumber}</td>
                    <td style={tdStyle}>
                      <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: pColor.bg, color: pColor.fg }}>
                        {c.priority}
                      </span>
                    </td>
                    <td style={tdStyle}>{c.status}</td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" onClick={() => onSelectComplaint?.(c)} style={btnStyle}>
                          {isTe ? 'పరిష్కరించు' : 'Resolve'}
                        </button>
                        {c.status !== 'ESCALATED' && c.status !== 'RESOLVED' && (
                          <button type="button" onClick={() => onEscalate?.(c.id)} style={{ ...btnStyle, color: '#b91c1c' }}>
                            Escalate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const controlStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  fontSize: 13,
  background: '#fff',
};
const thStyle: React.CSSProperties = { padding: '10px 12px', fontWeight: 600, color: '#475569' };
const tdStyle: React.CSSProperties = { padding: '10px 12px', verticalAlign: 'top' };
const btnStyle: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  background: '#fff',
  cursor: 'pointer',
  fontSize: 12,
};
