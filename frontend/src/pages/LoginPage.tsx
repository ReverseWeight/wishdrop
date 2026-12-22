import { useState, type FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { LogoIcon } from '../components/Icons';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Errore di rete');
      setLoading(false);
    }
  }

  const input = 'h-12 rounded-2xl border border-line bg-night px-4';

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-5 rounded-[32px] bg-panel p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-accent text-night">
            <LogoIcon className="size-6" />
          </div>
          <span className="font-display text-2xl font-bold">
            Wish<span className="text-accent">Drop</span>
          </span>
        </div>
        <h1 className="font-display text-xl font-semibold">{mode === 'login' ? 'Accedi' : 'Crea un account'}</h1>

        <label className="flex flex-col gap-2 text-sm">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col gap-2 text-sm">
          Password
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />
        </label>

        {error && <p role="alert" className="text-sm text-accent">{error}</p>}

        <button disabled={loading} className="h-12 rounded-2xl bg-accent font-semibold text-night disabled:opacity-60">
          {mode === 'login' ? 'Accedi' : 'Registrati'}
        </button>
        <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="text-sm text-info">
          {mode === 'login' ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}
        </button>
        <a href="#/" className="text-center text-sm text-muted hover:text-ink">
          Torna alle offerte
        </a>
      </form>
    </main>
  );
}
