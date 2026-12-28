import React, { useMemo, useState } from 'react';

export interface StaffTaskHistoryItem {
  id: string;
  referenceNumber: string;
  title: string;
  taskType: 'COMPLAINT' | 'SERVICE_REQUEST' | 'FIELD_VISIT';
  outcome: 'RESOLVED' | 'COMPLETED' | 'REJECTED' | 'ESCALATED';
  wardNumber: number;
  completedAt: string;
  resolutionHours?: number;
}

export interface StaffTaskHistoryPageProps {
  items: StaffTaskHistoryItem[];
  language?: 'en' | 'te';
}

export function StaffTaskHistoryPage({
  items,
  language = 'en',
}: StaffTaskHistoryPageProps) {
  const isTe = language === 'te';
  const [typeFilter, setTypeFilter] = useState<'ALL' | StaffTaskHistoryItem['taskType']>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (typeFilter !== 'ALL' && i.taskType !== typeFilter) return false;
      if (q && !`${i.referenceNumber} ${i.title}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, typeFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isTe ? 'రిఫరెన్స్ సంఖ్య లేదా శీర్షిక...' : 'Search reference or title...'}
          style={controlStyle}
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          style={controlStyle}
        >
          <option value="ALL">All Types</option>
          <option value="COMPLAINT">Complaints</option>
          <option value="SERVICE_REQUEST">Service Requests</option>
          <option value="FIELD_VISIT">Field Visits</option>
        </select>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
              <th style={thStyle}>Reference</th>
              <th style={thStyle}>Task</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Ward</th>
              <th style={thStyle}>Outcome</th>
              <th style={thStyle}>Completed</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                  {isTe ? 'పని చరిత్ర అందుబాటులో లేదు.' : 'No completed tasks found.'}
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={tdStyle}><strong>{item.referenceNumber}</strong></td>
                  <td style={tdStyle}>{item.title}</td>
                  <td style={tdStyle}>{item.taskType}</td>
                  <td style={tdStyle}>Ward {item.wardNumber}</td>
                  <td style={tdStyle}>
                    {item.outcome}
                    {item.resolutionHours !== undefined && (
                      <div style={{ fontSize: 11, color: '#64748b' }}>{item.resolutionHours}h</div>
                    )}
                  </td>
                  <td style={tdStyle}>{item.completedAt}</td>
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
const tdStyle: React.CSSProperties = { padding: '10px 12px' };
