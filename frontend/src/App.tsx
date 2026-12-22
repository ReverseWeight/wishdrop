import { useEffect, useState } from 'react';
import { useAuth } from './lib/auth';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';

// Two pages are enough, so no router library: the page is in the URL hash
// (#/ = public home, #/wishlist = the user's wishlist). Back and forward of the browser work.
function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export default function App() {
  const { user } = useAuth();
  const hash = useHash();

  if (hash !== '#/wishlist') return <HomePage />;
  if (user === undefined) {
    return <p className="p-10 text-muted">Caricamento…</p>;
  }
  return user ? <DashboardPage /> : <LoginPage />;
}
