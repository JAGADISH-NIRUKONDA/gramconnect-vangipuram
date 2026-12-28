import React, { useState } from 'react';

export interface FieldVisitReport {
  id: string;
  referenceNumber: string;
  wardNumber: number;
  locationNote: string;
  findings: string;
  photoUrl?: string;
  visitedAt: string;
  status: 'SUBMITTED' | 'VERIFIED';
}

export interface CreateFieldVisitPayload {
  referenceNumber: string;
  wardNumber: number;
  locationNote: string;
  findings: string;
  photoUrl?: string;
}

export interface FieldVisitReportsPageProps {
  reports: FieldVisitReport[];
  onSubmitReport?: (payload: CreateFieldVisitPayload) => void;
  language?: 'en' | 'te';
}

export function FieldVisitReportsPage({
  reports,
  onSubmitReport,
  language = 'en',
}: FieldVisitReportsPageProps) {
  const isTe = language === 'te';
  const [referenceNumber, setReferenceNumber] = useState('');
  const [wardNumber, setWardNumber] = useState(1);
  const [locationNote, setLocationNote] = useState('');
  const [findings, setFindings] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!referenceNumber.trim() || !findings.trim()) return;
    onSubmitReport?.({
      referenceNumber: referenceNumber.trim(),
      wardNumber,
      locationNote: locationNote.trim(),
      findings: findings.trim(),
      photoUrl: photoUrl.trim() || undefined,
    });
    setReferenceNumber('');
    setLocationNote('');
    setFindings('');
    setPhotoUrl('');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: 16,
          display: 'grid',
          gap: 12,
        }}
      >
        <h2 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>
          {isTe ? 'కొత్త క్షేత్ర సందర్శన నివేదిక' : 'New Field Visit Report'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
          <input
            required
            placeholder="Reference # (e.g. CMP-VGP-2026-00001)"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            style={inputStyle}
          />
          <input
            type="number"
            min={1}
            value={wardNumber}
            onChange={(e) => setWardNumber(Number(e.target.value) || 1)}
            placeholder="Ward #"
            style={inputStyle}
          />
        </div>
        <input
          placeholder={isTe ? 'స్థలం / ల్యాండ్‌మార్క్' : 'Location / landmark'}
          value={locationNote}
          onChange={(e) => setLocationNote(e.target.value)}
          style={inputStyle}
        />
        <textarea
          required
          rows={3}
          placeholder={isTe ? 'క్షేత్ర పరిశీలన వివరాలు...' : 'Field inspection findings...'}
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
          style={inputStyle}
        />
        <input
          type="url"
          placeholder="Photo URL (optional)"
          value={photoUrl}
          onChange={(e) => setPhotoUrl(e.target.value)}
          style={inputStyle}
        />
        <div>
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: '#0f172a',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {isTe ? 'నివేదిక సమర్పించండి' : 'Submit Report'}
          </button>
        </div>
      </form>

      <section
        style={{
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: 16,
        }}
      >
        <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>
          {isTe ? 'సమర్పించిన నివేదికలు' : 'Submitted Reports'} ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No field visit reports yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
            {reports.map((r) => (
              <li
                key={r.id}
                style={{
                  border: '1px solid #f1f5f9',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong>{r.referenceNumber} · Ward {r.wardNumber}</strong>
                  <span style={{ fontSize: 11, color: '#64748b' }}>{r.visitedAt} · {r.status}</span>
                </div>
                {r.locationNote && (
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>{r.locationNote}</div>
                )}
                <div>{r.findings}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  fontSize: 13,
  width: '100%',
  boxSizing: 'border-box',
};
