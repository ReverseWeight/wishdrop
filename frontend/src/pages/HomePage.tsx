import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { HomeData } from '../lib/types';
import { savePendingGame } from '../lib/pendingGame';
import FeaturedDeal from '../components/FeaturedDeal';
import DealCard from '../components/DealCard';
import NavMenu from '../components/NavMenu';
import SearchBar from '../components/SearchBar';
import AddGameDialog, { type ChosenGame } from '../components/AddGameDialog';

type Grouping = 'fame' | 'genre';

const tab = 'rounded-full px-4 py-2 text-sm font-semibold transition-colors';

export default function HomePage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState('');
  const [grouping, setGrouping] = useState<Grouping>('fame');
  const [adding, setAdding] = useState<ChosenGame | null>(null);
  const [added, setAdded] = useState('');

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

  // From a home card or a search result.
  function addToWishlist(game: ChosenGame) {
    const chosen = { itadId: game.itadId, title: game.title, coverUrl: game.coverUrl, priceCents: game.priceCents };
    if (user) {
      setAdding(chosen);
    } else {
      // Login first, then the wishlist page opens the dialog with this game.
      savePendingGame(chosen);
      window.location.hash = '#/wishlist';
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-8 p-4 md:p-6">
      <header className="flex flex-wrap items-center gap-3">
        <NavMenu page="home" loggedIn={!!user} onLogout={logout} />
        <span className="font-display text-2xl font-bold">
          Wish<span className="text-accent">Drop</span>
        </span>
        <SearchBar onAdd={addToWishlist} />
        <a href="#/wishlist" className="ml-auto flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-night">
          {user ? 'La mia wishlist' : 'Accedi'}
        </a>
      </header>

      <main className="flex flex-col gap-8">
        {error && <p className="rounded-2xl bg-panel px-5 py-4 text-muted">{error}</p>}
        {added && (
          <p role="status" className="fixed bottom-6 left-1/2 z-30 w-[min(480px,92vw)] -translate-x-1/2 rounded-2xl bg-panel-2 px-5 py-4 text-sm shadow-2xl">
            {added} è nella tua wishlist.{' '}
            <a href="#/wishlist" className="font-semibold text-accent">Vai alla wishlist</a>
          </p>
        )}
        {!data && !error && <p className="text-muted">Carico le offerte…</p>}

        {data?.featured && <FeaturedDeal game={data.featured} onAdd={addToWishlist} />}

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
                    <DealCard key={game.itadId} game={game} onAdd={addToWishlist} />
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

      {adding && (
        <AddGameDialog
          game={adding}
          onClose={() => setAdding(null)}
          onAdded={(item) => {
            setAdded(item.title);
            setAdding(null);
          }}
        />
      )}
    </div>
  );
}
