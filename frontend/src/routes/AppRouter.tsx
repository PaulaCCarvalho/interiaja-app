import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  useParams,
} from "react-router-dom";
import { ParticipantView } from "../pages/ParticipantView";
import { PresentationEditor } from "../pages/PresentationEditor";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../components/app/AppLayout";
import { Login } from "../pages/Login";
import { Register } from "../pages/Register";
import { Dashboard } from "../pages/Dashboard";
import { SessionManager } from "../pages/SessionManager";
import ReportsPage from "../pages/Reports";
import { AlertDemo } from "../pages/AlertDemo";
import { Home } from "../pages/Home";
import { LoadingState } from "../components/loading/LoadingState";
import { GenerateContentPage } from "@/pages/GenerateContentPage";

const PresentationEditorWrapper = () => {
  const { presentationId } = useParams<{ presentationId: string }>();

  return (
    <AppLayout presentationId={presentationId}>
      <PresentationEditor />
    </AppLayout>
  );
};

const SessionManagerWrapper = () => {
  const { presentationId } = useParams<{ presentationId: string }>();

  return (
    <AppLayout presentationId={presentationId}>
      <SessionManager />
    </AppLayout>
  );
};

const GenerateContentPageWrapper = () => {
  const { presentationId } = useParams<{ presentationId: string }>();

  return (
    <AppLayout presentationId={presentationId}>
      <GenerateContentPage />
    </AppLayout>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return (
      <LoadingState
        variant="light"
        message="Carregando suas apresentações..."
      />
    );
  }

  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingState variant="light" message="Carregando..." />;
  }

  return !isLoggedIn ? children : <Navigate to="/" replace />;
};

const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/presentation/edit/:presentationId"
          element={
            <ProtectedRoute>
              <PresentationEditorWrapper />
            </ProtectedRoute>
          }
        />

        <Route
          path="/presentation/:presentationId/session"
          element={
            <ProtectedRoute>
              <SessionManagerWrapper />
            </ProtectedRoute>
          }
        />

        <Route
          path="/presentations/reports"
          element={
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/presentation/:presentationId/generate"
          element={
            <ProtectedRoute>
              <GenerateContentPageWrapper />
            </ProtectedRoute>
          }
        />

        {/* <Route path="/alert-demo" element={<AlertDemo />} /> */}
        <Route path="/pin/:pinCode" element={<ParticipantView />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export { AppRouter };
