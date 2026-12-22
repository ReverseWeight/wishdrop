import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { HomeData } from '../lib/types';
import FeaturedDeal from '../components/FeaturedDeal';
import DealCard from '../components/DealCard';
import { LogoIcon } from '../components/Icons';

type Grouping = 'fame' | 'genre';

const tab = 'rounded-full px-4 py-2 text-sm font-semibold transition-colors';

export default function HomePage() {
  const { user } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState('');
  const [grouping, setGrouping] = useState<Grouping>('fame');

  useEffect(() => {
    api<HomeData>('/home')
      .then(setData)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 503) {
          setError('Il server non ha la chiave di IsThereAnyDeal: impostala in ITAD_API_KEY nel file backend/.env.');
        } else {
          setError('IsThereAnyDeal non risponde in questo momento. Riprova tra qualche minuto.');
        }
      });
  }, []);

  const sections = grouping === 'fame' ? data?.byFame : data?.byGenre;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-8 p-4 md:p-6">
      <header className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-accent text-night">
          <LogoIcon className="size-6" />
        </div>
        <span className="font-display text-2xl font-bold">
          Wish<span className="text-accent">Drop</span>
        </span>
        <a href="#/wishlist" className="ml-auto flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-night">
          {user ? 'La mia wishlist' : 'Accedi'}
        </a>
      </header>

      <main className="flex flex-col gap-8">
        {error && <p className="rounded-2xl bg-panel px-5 py-4 text-muted">{error}</p>}
        {!data && !error && <p className="text-muted">Carico le offerte…</p>}

        {data?.featured && <FeaturedDeal game={data.featured} />}

        {data && (
          <>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Raggruppa i giochi">
              <button className={`${tab} ${grouping === 'fame' ? 'bg-ink text-night' : 'bg-panel text-muted'}`} onClick={() => setGrouping('fame')} aria-pressed={grouping === 'fame'}>
                Più famosi
              </button>
              <button className={`${tab} ${grouping === 'genre' ? 'bg-ink text-night' : 'bg-panel text-muted'}`} onClick={() => setGrouping('genre')} aria-pressed={grouping === 'genre'}>
                Per genere
              </button>
            </div>

            {sections?.map((section) => (
              <section key={section.title} className="flex flex-col gap-4" aria-label={section.title}>
                <h2 className="font-display text-2xl font-semibold">{section.title}</h2>
                {/* One row per section, scrolled sideways (on phones with the finger). */}
                <div className="-mx-4 flex snap-x scroll-px-4 gap-5 overflow-x-auto px-4 pb-3 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] md:-mx-6 md:scroll-px-6 md:px-6">
                  {section.games.map((game) => (
                    <DealCard key={game.itadId} game={game} />
                  ))}
                </div>
              </section>
            ))}

            <p className="text-xs text-muted">
              Prezzi in euro da IsThereAnyDeal, giochi gratuiti esclusi. Aggiornati alle{' '}
              {new Date(data.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
