import { Link } from 'react-router-dom';
import { Card } from '../../components/DashboardPlaceholder';
import './public.css';

const census = 'https://villageinfo.in/andhra-pradesh/guntur/prathipadu/vangipuram/';
const archive = 'https://censusindia.gov.in/nada/index.php/catalog/30147/download/33328/41956_1961_GUN.pdf#page=66';

export function VillageOverview() {
  return (
    <div className="visitor overview">
      <Link to="/">← Public Visitor</Link>
      <Card>
        <div className="intro">
          <span className="eyebrow">Village overview</span>
          <h1>Vangipuram</h1>
          <p>Prathipadu mandal, Guntur district, Andhra Pradesh, India</p>
        </div>
      </Card>

      <h2>Population · 2011 Census</h2>
      <dl className="population">
        <div><dt>Residents</dt><dd>3,699</dd></div>
        <div><dt>Households</dt><dd>1,093</dd></div>
        <div><dt>Literacy rate</dt><dd>56.10%</dd></div>
      </dl>
      <a href={census}>VillageInfo census summary</a>

      <h2>Village life</h2>
      <div className="visitor-grid">
        <article>
          <h3>History</h3>
          <p>The 1961 Guntur census account describes farming and trade in Vangipuram.
            It also records a temple fair with music, storytelling and stalls selling toys.</p>
          <a href={archive}>Guntur census archive (PDF)</a>
        </article>
        <article>
          <h3>Public facilities</h3>
          <p>A 2011 directory lists MPPS (HE) Vangipuram, a Telugu-medium primary school.
            Current school and health facility details are awaiting verification.</p>
          <a href="https://liko.in/schools-in-india/school-id-495977">School directory</a>
        </article>
        <article>
          <h3>Important landmarks</h3>
          <p>The district archive describes the Sri Lakshmi Vallabharayaswamy and
            Agastheswaraswamy temples. Visiting hours are unavailable.</p>
          <a href={archive}>Historic temple records (PDF)</a>
        </article>
      </div>
    </div>
  );
}
