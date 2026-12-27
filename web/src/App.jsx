import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { RequireAuth } from './components/layout/Guards.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MapPage from './pages/MapPage.jsx';
import RoutePlannerPage from './pages/RoutePlannerPage.jsx';
import FinderPage from './pages/FinderPage.jsx';
import BuildingDetailsPage from './pages/BuildingDetailsPage.jsx';
import FacilitiesPage from './pages/FacilitiesPage.jsx';
import WashroomsPage from './pages/WashroomsPage.jsx';
import ReportIssuePage from './pages/ReportIssuePage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/route" element={<RoutePlannerPage />} />
        <Route path="/finder" element={<FinderPage />} />
        <Route path="/buildings/:buildingId" element={<BuildingDetailsPage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/washrooms" element={<WashroomsPage />} />
        <Route path="/report" element={<ReportIssuePage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
