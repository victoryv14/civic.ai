import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Spinner } from "./components/ui/Badges";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import CitizenDashboard from "./pages/citizen/CitizenDashboard";
import SubmitComplaint from "./pages/citizen/SubmitComplaint";
import MyReports from "./pages/citizen/MyReports";
import TrackTicket from "./pages/citizen/TrackTicket";
import Notifications from "./pages/Notifications";
import OfficerDashboard from "./pages/officer/OfficerDashboard";
import MasterTickets from "./pages/officer/MasterTickets";
import MasterTicketDetail from "./pages/officer/MasterTicketDetail";
import Analytics from "./pages/officer/Analytics";

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-7 w-7 text-brand-600" />
        <p className="text-sm text-ink-500">Loading SmartCivic…</p>
      </div>
    </div>
  );
}

function RequireAuth({ children, officer }: { children: React.ReactNode; officer?: boolean }) {
  const { session, loading, isOfficer } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!session) return <Navigate to="/auth" state={{ from: location }} replace />;
  if (officer && !isOfficer) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  const { session, loading, role } = useAuth();

  return (
    <Routes>
      <Route path="/" element={session && !loading ? <Navigate to={role === "officer" || role === "admin" ? "/officer/dashboard" : "/app/dashboard"} replace /> : <Landing />} />
      <Route path="/auth" element={session && !loading ? <Navigate to={role === "officer" || role === "admin" ? "/officer/dashboard" : "/app/dashboard"} replace /> : <Auth />} />

      {/* Citizen */}
      <Route path="/app/dashboard" element={<RequireAuth><CitizenDashboard /></RequireAuth>} />
      <Route path="/app/submit" element={<RequireAuth><SubmitComplaint /></RequireAuth>} />
      <Route path="/app/reports" element={<RequireAuth><MyReports /></RequireAuth>} />
      <Route path="/app/track/:ticketId" element={<RequireAuth><TrackTicket /></RequireAuth>} />
      <Route path="/app/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />

      {/* Officer */}
      <Route path="/officer/dashboard" element={<RequireAuth officer><OfficerDashboard /></RequireAuth>} />
      <Route path="/officer/tickets" element={<RequireAuth officer><MasterTickets /></RequireAuth>} />
      <Route path="/officer/tickets/:id" element={<RequireAuth officer><MasterTicketDetail /></RequireAuth>} />
      <Route path="/officer/analytics" element={<RequireAuth officer><Analytics /></RequireAuth>} />
      <Route path="/officer/notifications" element={<RequireAuth officer><Notifications /></RequireAuth>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
