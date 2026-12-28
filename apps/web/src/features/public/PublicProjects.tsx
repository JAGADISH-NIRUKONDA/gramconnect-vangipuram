import { Link, useSearchParams } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import './public.css';

const statuses = {
  PLANNED: 'Planned',
  IN_PROGRESS: 'In progress',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
};

type PublicProject = {
  id: string;
  name: string;
  description: string;
  status: keyof typeof statuses;
  completionPercentage: number;
};

export function PublicProjects({ projects = [] }: { projects?: PublicProject[] }) {
  const [params, setParams] = useSearchParams();
  const selected = params.get('status') ?? '';
  const status = Object.hasOwn(statuses, selected) ? selected : '';
  const visible = status ? projects.filter(project => project.status === status) : projects;

  return (
    <div className="visitor projects">
      <Card>
        <div className="intro">
          <span className="eyebrow">Vangipuram</span>
          <h1>Development projects</h1>
        </div>
      </Card>
      <div className="visitor-links">
        <Link to="/">← Public Visitor</Link>
        <label>
          Project status
          <select value={status} onChange={event => {
            const value = event.target.value;
            setParams(value ? { status: value } : {});
          }}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="visitor-grid" aria-live="polite">
        {!visible.length && (
          <article>
            <h2>{status ? 'No projects with this status' : 'No public projects yet'}</h2>
            {status ? <Link to="/projects">View all projects</Link> :
              <p>Project details and progress will appear here when published.</p>}
          </article>
        )}
        {visible.map(project => {
          const percent = Math.max(0, Math.min(100, project.completionPercentage));
          return (
            <article key={project.id}>
              <span className="eyebrow">{statuses[project.status]}</span>
              <h2>{project.name}</h2>
              <p>{project.description}</p>
              <progress aria-label={`${project.name} completion`} value={percent} max={100} />
              <strong>{percent}% complete</strong>
            </article>
          );
        })}
      </div>
    </div>
  );
}
