import { Link } from 'react-router-dom';
import { DashboardPlaceholder } from '../../components/DashboardPlaceholder';
import { useAuth } from '../citizens/AuthContext';

// Citizen sessions cannot establish ward membership. Keep the dashboard unmounted
// until the server verifies both the WARD_MEMBER role and its ward assignments.
export function WardMember() {
  const { session } = useAuth();
  return (
    <DashboardPlaceholder title="Ward member access unavailable">
      <p>Ward member sign-in is not available yet. This page requires a verified ward assignment.</p>
      {session ? <Link to="/citizen">Citizen dashboard</Link> : <Link to="/">Public Visitor</Link>}
    </DashboardPlaceholder>
  );
}
