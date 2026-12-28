import React, { useMemo, useState } from 'react';

export interface StaffServiceRequestItem {
  id: string;
  requestNumber: string;
  title: string;
  category: string;
  wardNumber: number;
  status: string;
  createdAt: string;
}

export interface AssignedServiceRequestsPageProps {
  requests: StaffServiceRequestItem[];
  onApprove?: (id: string) => void;
  onRequestInfo?: (id: string) => void;
  onComplete?: (id: string) => void;
  onReject?: (id: string) => void;
  language?: 'en' | 'te';
}

export function AssignedServiceRequestsPage({
  requests,
  onApprove,
  onRequestInfo,
  onComplete,
  onReject,
  language = 'en',
}: AssignedServiceRequestsPageProps) {
  const isTe = language === 'te';
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.requestNumber} ${r.title} ${r.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [requests, statusFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isTe ? 'అభ్యర్థన సంఖ్య లేదా శీర్షిక...' : 'Search request number or title...'}
          style={controlStyle}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={controlStyle}
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="INFO_REQUESTED">Info Requested</option>
          <option value="APPROVED">Approved</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
              <th style={thStyle}>Request #</th>
              <th style={thStyle}>Service</th>
              <th style={thStyle}>Ward</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                  {isTe ? 'సేవా అభ్యర్థనలు లేవు.' : 'No service requests found.'}
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={tdStyle}><strong>{r.requestNumber}</strong></td>
                  <td style={tdStyle}>
                    <div>{r.title}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{r.category}</div>
                  </td>
                  <td style={tdStyle}>Ward {r.wardNumber}</td>
                  <td style={tdStyle}>{r.status}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW') && (
                        <>
                          <button type="button" onClick={() => onApprove?.(r.id)} style={{ ...btnStyle, color: '#15803d' }}>
                            Approve
                          </button>
                          <button type="button" onClick={() => onRequestInfo?.(r.id)} style={btnStyle}>
                            Request Info
                          </button>
                          <button type="button" onClick={() => onReject?.(r.id)} style={{ ...btnStyle, color: '#b91c1c' }}>
                            Reject
                          </button>
                        </>
                      )}
                      {(r.status === 'APPROVED' || r.status === 'IN_PROGRESS') && (
                        <button type="button" onClick={() => onComplete?.(r.id)} style={{ ...btnStyle, color: '#1d4ed8' }}>
                          Complete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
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
