import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPlaceholder } from './components/DashboardPlaceholder';
import { PublicVisitor } from './features/public';
import { PublicNotices } from './features/public/PublicNotices';
import { Citizen } from './features/citizens';
import { WardMember } from './features/wards';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<PublicVisitor />} />
          <Route path="notices" element={<PublicNotices />} />
          <Route path="citizen" element={<Citizen />} />
          <Route path="ward-member" element={<WardMember />} />
          <Route path="*" element={<DashboardPlaceholder title="Page not found" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
