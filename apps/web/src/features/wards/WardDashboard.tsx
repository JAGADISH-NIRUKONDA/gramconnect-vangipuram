import { Link } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import '../citizens/dashboard.css';
import './wards.css';

type WardSummary = {
  wardNumber: number;
  name: string;
  households?: number;
  residents?: number;
  pendingComplaints?: number;
  resolvedComplaints?: number;
};

// Presentational only. The caller must supply server-scoped summaries.
export function WardDashboard({ memberName, wards }: { memberName: string; wards: WardSummary[] }) {
  return (
    <div className="ward-dashboard">
      <aside className="citizen-panel">
        <strong>My wards</strong>
        <nav aria-label="Ward dashboard">
          {wards.map(ward => (
            <a key={ward.wardNumber} href={`#ward-${ward.wardNumber}`}>Ward {ward.wardNumber}</a>
          ))}
          <a href="#projects">Development projects</a>
        </nav>
      </aside>
      <div className="citizen-content">
        <Card>
          <div className="intro">
            <span className="eyebrow">Ward member dashboard</span>
            <h1>Welcome, {memberName}</h1>
          </div>
        </Card>
        {wards.map(ward => (
          <section className="ward-summary" key={ward.wardNumber} id={`ward-${ward.wardNumber}`}>
            <div className="citizen-panel">
              <span className="eyebrow">Ward {ward.wardNumber}</span>
              <h2>{ward.name}</h2>
              <p>Vangipuram, Andhra Pradesh</p>
            </div>
            <dl className="citizen-stats">
              <div className="citizen-panel"><dt>Households</dt><dd>{ward.households ?? 'Unavailable'}</dd></div>
              <div className="citizen-panel"><dt>Residents</dt><dd>{ward.residents ?? 'Unavailable'}</dd></div>
            </dl>
            <div className="citizen-panel">
              <h3>Complaint overview</h3>
              <dl>
                <div><dt>Pending</dt><dd>{ward.pendingComplaints ?? 'Unavailable'}</dd></div>
                <div><dt>Resolved</dt><dd>{ward.resolvedComplaints ?? 'Unavailable'}</dd></div>
              </dl>
            </div>
          </section>
        ))}
        <section className="citizen-panel" id="projects">
          <h2>Public development projects</h2>
          <Link to="/projects?status=IN_PROGRESS">In progress →</Link>
          <Link to="/projects?status=COMPLETED">Completed →</Link>
        </section>
      </div>
    </div>
  );
}
