import { Link } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import './public.css';

const topics = [
  {
    id: 'notices',
    label: 'Notices',
    title: 'Village announcements',
    text: 'Look here for Gram Sabha meeting dates, public notices and changes to local services.',
    icon: 'M3 10v4h4l12 5V5L7 10H3Zm4 0v4l2 6h3l-1-4M22 10v4',
  },
  {
    id: 'projects',
    label: 'Development projects',
    title: 'Local development',
    text: 'Updates on village works such as road repairs, drainage and water supply will appear here.',
    icon: 'M3 21h18M5 21V4h9v17m0-12h5v12M8 8h3m-3 4h3m-3 4h3',
  },
  {
    id: 'services',
    label: 'Citizen services',
    title: 'Help for residents',
    text: 'The citizen dashboard will help residents follow service requests and report local issues.',
    icon: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
  },
];

export function PublicVisitor() {
  return (
    <div className="visitor">
      <Card>
        <div className="intro">
          <span className="eyebrow">Andhra Pradesh · India</span>
          <h1>Welcome to <span>Vangipuram</span></h1>
          <p>Find village news, local projects and services from the GramConnect community.</p>
        </div>
      </Card>

      <nav className="visitor-links" aria-label="Quick links">
        <strong>Quick links</strong>
        <Link to="/village">Village overview <span aria-hidden="true">→</span></Link>
        {topics.map(({ id, label }) => id === 'notices' || id === 'projects' ? (
          <Link key={id} to={`/${id}`}>{label} <span aria-hidden="true">→</span></Link>
        ) : (
          <a key={id} href={`#${id}`}>{label} <span aria-hidden="true">↓</span></a>
        ))}
      </nav>

      <h2>Village information</h2>
      <div className="visitor-grid">
        {topics.map(({ id, title, text, icon }) => (
          <article key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            <h3 id={`${id}-title`}>{title}</h3>
            <p>{text}</p>
            {id === 'notices' && <Link to="/notices">View notices <span aria-hidden="true">→</span></Link>}
            {id === 'projects' && <Link to="/projects">View projects <span aria-hidden="true">→</span></Link>}
            {id === 'services' && <Link to="/citizen">Citizen dashboard <span aria-hidden="true">→</span></Link>}
          </article>
        ))}
      </div>
    </div>
  );
}
