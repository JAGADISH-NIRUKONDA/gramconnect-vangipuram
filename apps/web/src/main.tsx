import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPlaceholder } from './components/DashboardPlaceholder';
import { PublicVisitor } from './features/public';
import { VillageOverview } from './features/public/VillageOverview';
import { PublicNotices } from './features/public/PublicNotices';
import { PublicProjects } from './features/public/PublicProjects';
import { Citizen, HouseholdPage } from './features/citizens';
import { Profile } from './features/citizens/Profile';
import { AuthProvider, ProtectedRoute } from './features/citizens/AuthContext';
import { Login } from './features/citizens/Login';
import { WardMember } from './features/wards';
import { WardProtected } from './features/wards/WardAuth';
import { StaffOverviewPage } from './features/staff';
import { StaffProtected } from './features/staff/StaffAuth';
import { AdminDashboard } from './features/admin/AdminDashboard';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<AuthProvider />}>
          <Route element={<Layout />}>
            <Route index element={<PublicVisitor />} />
            <Route path="village" element={<VillageOverview />} />
            <Route path="notices" element={<PublicNotices />} />
            <Route path="projects" element={<PublicProjects />} />
            <Route path="login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="citizen" element={<Citizen />} />
              <Route path="citizen/profile" element={<Profile />} />
              <Route path="citizen/household" element={<HouseholdPage />} />
            </Route>
            <Route path="ward-member" element={<WardProtected><WardMember /></WardProtected>} />
            <Route path="staff" element={<StaffProtected><StaffOverviewPage stats={{ assignedComplaints: 0, pendingServiceRequests: 0, resolvedToday: 0, escalatedComplaints: 0, activeFieldVisits: 0 }} activities={[]} /></StaffProtected>} />
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="*" element={<DashboardPlaceholder title="Page not found" />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
