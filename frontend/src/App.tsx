import { useAuth } from './lib/auth';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const { user } = useAuth();

  if (user === undefined) {
    return <p className="p-10 text-muted">Caricamento…</p>;
  }
  return user ? <DashboardPage /> : <LoginPage />;
}
