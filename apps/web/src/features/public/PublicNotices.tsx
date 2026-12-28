import { Link, useSearchParams } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import './public.css';

const categories = {
  GRAM_SABHA: 'Gram Sabha',
  WATER_SUPPLY: 'Water supply',
  HEALTH: 'Health',
  TAX_DEADLINE: 'Tax deadlines',
  POWER_OUTAGE: 'Power outages',
  SCHEME_UPDATE: 'Scheme updates',
  EMERGENCY: 'Emergency',
  GENERAL: 'General',
};

type Notice = {
  id: string;
  title: string;
  body: string;
  category: keyof typeof categories;
  status: string;
  publishedAt: string | null;
  expiresAt: string | null;
  wardNumbers: number[];
};

// No public notices route is mounted by the API yet.
export function PublicNotices({ notices = [] }: { notices?: Notice[] }) {
  const [params, setParams] = useSearchParams();
  const selected = params.get('category') ?? '';
  const category = Object.hasOwn(categories, selected) ? selected : '';
  const now = Date.now();
  const visible = notices.filter((notice): notice is Notice & { publishedAt: string } =>
    notice.status === 'PUBLISHED' && notice.wardNumbers.length === 0 &&
    notice.publishedAt !== null && Date.parse(notice.publishedAt) <= now &&
    (notice.expiresAt === null || Date.parse(notice.expiresAt) > now) &&
    (!category || notice.category === category)
  );

  return (
    <div className="visitor notices">
      <Card>
        <div className="intro">
          <span className="eyebrow">Vangipuram</span>
          <h1>Notices and announcements</h1>
        </div>
      </Card>
      <div className="visitor-links">
        <Link to="/">← Public Visitor</Link>
        <label>
          Category
          <select value={category} onChange={event => {
            const value = event.target.value;
            setParams(value ? { category: value } : {});
          }}>
            <option value="">All categories</option>
            {Object.entries(categories).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="visitor-grid" aria-live="polite">
        {visible.length === 0 && (
          <article>
            <h2>{category ? 'No notices in this category' : 'No public notices yet'}</h2>
            {category ? <Link to="/notices">View all categories</Link> :
              <p>Village announcements will appear here when published.</p>}
          </article>
        )}
        {visible.map(notice => (
          <article key={notice.id}>
            <span className="eyebrow">{categories[notice.category]}</span>
            <h2>{notice.title}</h2>
            <time dateTime={notice.publishedAt}>
              {new Date(notice.publishedAt).toLocaleDateString('en-IN', {
                dateStyle: 'long', timeZone: 'Asia/Kolkata',
              })}
            </time>
            <p>{notice.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
