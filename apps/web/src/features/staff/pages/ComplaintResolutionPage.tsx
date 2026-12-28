import React, { useState } from 'react';
import type { StaffComplaintItem } from './AssignedComplaintsPage';

export interface ResolutionHistoryItem {
  id: string;
  action: string;
  actor: string;
  note?: string;
  timestamp: string;
}

export interface ComplaintResolutionPayload {
  complaintId: string;
  status: 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED' | 'REJECTED';
  note: string;
  proofPhotoUrl?: string;
  isInternalNote?: boolean;
}

export interface ComplaintResolutionPageProps {
  complaint: StaffComplaintItem & { description?: string };
  history: ResolutionHistoryItem[];
  onSubmitUpdate?: (payload: ComplaintResolutionPayload) => void;
  onBack?: () => void;
  language?: 'en' | 'te';
}

export function ComplaintResolutionPage({
  complaint,
  history,
  onSubmitUpdate,
  onBack,
  language = 'en',
}: ComplaintResolutionPageProps) {
  const isTe = language === 'te';
  const [status, setStatus] = useState<ComplaintResolutionPayload['status']>('RESOLVED');
  const [note, setNote] = useState('');
  const [proofPhotoUrl, setProofPhotoUrl] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    onSubmitUpdate?.({
      complaintId: complaint.id,
      status,
      note: note.trim(),
      proofPhotoUrl: proofPhotoUrl.trim() || undefined,
      isInternalNote,
    });
    setNote('');
    setProofPhotoUrl('');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          style={{ alignSelf: 'flex-start', padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: 12 }}
        >
          ← {isTe ? 'వెనుకకు' : 'Back to Complaints'}
        </button>
      )}

      <section style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              {complaint.complaintNumber} · Ward {complaint.wardNumber} · {complaint.category}
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '4px 0' }}>{complaint.title}</h2>
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 999, background: '#f1f5f9', height: 'fit-content' }}>
            {complaint.status} · {complaint.priority}
          </span>
        </div>
        {complaint.description && (
          <p style={{ fontSize: 13, color: '#334155', margin: '8px 0 0' }}>{complaint.description}</p>
        )}
      </section>

      <form onSubmit={handleSubmit} style={{ ...cardStyle, display: 'grid', gap: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>
          {isTe ? 'పరిష్కార నవీకరణ' : 'Update Resolution'}
        </h3>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ComplaintResolutionPayload['status'])}
          style={inputStyle}
        >
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ESCALATED">Escalated</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <textarea
          required
          rows={3}
          placeholder={isTe ? 'తీసుకున్న చర్యలు / పరిష్కార గమనిక...' : 'Action taken / resolution note...'}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={inputStyle}
        />
        <input
          type="url"
          placeholder="Proof photo URL (optional)"
          value={proofPhotoUrl}
          onChange={(e) => setProofPhotoUrl(e.target.value)}
          style={inputStyle}
        />
        <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, color: '#475569' }}>
          <input
            type="checkbox"
            checked={isInternalNote}
            onChange={(e) => setIsInternalNote(e.target.checked)}
          />
          {isTe ? 'అంతర్గత గమనిక (పౌరులకు కనిపించదు)' : 'Internal note (hidden from citizen)'}
        </label>
        <div>
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {isTe ? 'నవీకరణ సేవ్ చేయండి' : 'Save Update'}
          </button>
        </div>
      </form>

      <section style={cardStyle}>
        <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 10px' }}>
          {isTe ? 'నవీకరణ చరిత్ర' : 'Timeline'}
        </h3>
        {history.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No updates recorded yet.</p>
        ) : (
          <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
            {history.map((h) => (
              <li key={h.id} style={{ borderLeft: '2px solid #cbd5e1', paddingLeft: 12, fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{h.action}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{h.actor} · {h.timestamp}</div>
                {h.note && <div style={{ marginTop: 2 }}>{h.note}</div>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 10,
  padding: 16,
};
const inputStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  fontSize: 13,
  width: '100%',
  boxSizing: 'border-box',
};
