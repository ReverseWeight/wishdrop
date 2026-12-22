import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatEuro } from '../lib/money';
import type { SearchResult } from '../lib/types';
import type { ChosenGame } from './AddGameDialog';
import { PlusIcon } from './Icons';

type Status = 'idle' | 'loading' | 'done' | 'error';

// Search box of the home page: results with the best price, a link to the offer and a + to follow the game.
export default function SearchBar({ onAdd }: { onAdd: (game: ChosenGame) => void }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Wait 400 ms after the last key press before searching (debounce).
  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    let stale = false; // an older search that ends later must not overwrite a newer one
    const timer = setTimeout(() => {
      api<SearchResult[]>(`/home/search?q=${encodeURIComponent(q)}`)
        .then((list) => {
          if (stale) return;
          setResults(list);
          setStatus('done');
        })
        .catch((err) => {
          if (stale) return;
          setError(err instanceof ApiError && err.status === 429 ? 'Troppe ricerche, aspetta un minuto' : 'Ricerca non disponibile, riprova');
          setStatus('error');
        });
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [text]);

  // Close the results when clicking outside or pressing Esc.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const showPanel = open && status !== 'idle';

  return (
    <div ref={box} className="relative order-last w-full md:order-none md:mx-auto md:max-w-md md:flex-1">
      <label htmlFor="home-search" className="sr-only">Cerca un gioco</label>
      <input
        id="home-search"
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Cerca un gioco, es. Hollow Knight"
        autoComplete="off"
        className="h-11 w-full rounded-full border border-line bg-panel px-5 text-sm placeholder:text-muted"
      />

      {showPanel && (
        <div className="absolute top-13 right-0 left-0 z-20 max-h-[70vh] overflow-y-auto rounded-3xl bg-panel p-2 shadow-2xl">
          {status === 'loading' && <p className="p-3 text-sm text-muted">Cerco…</p>}
          {status === 'error' && <p className="p-3 text-sm text-accent">{error}</p>}
          {status === 'done' && results.length === 0 && (
            <p className="p-3 text-sm text-muted">
              Nessun gioco trovato. Prova col titolo completo, es. “Grand Theft Auto V” invece di “gta”.
            </p>
          )}
          {status === 'done' && (
            <ul className="flex flex-col gap-1">
              {results.map((game) => (
                <li key={game.itadId} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-panel-2">
                  <div className="h-11 w-22 shrink-0 overflow-hidden rounded-lg bg-panel-2">
                    {game.coverUrl && <img src={game.coverUrl} alt="" className="size-full object-cover" />}
                  </div>
                  <a href={game.url ?? undefined} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{game.title}</span>
                    <span className="text-xs text-muted">
                      {game.priceCents === null ? (
                        'Prezzo non disponibile'
                      ) : (
                        <>
                          <span className="font-semibold text-ink">{game.priceCents === 0 ? 'Gratis' : formatEuro(game.priceCents)}</span>
                          {game.cutPct > 0 && <span className="text-accent"> -{game.cutPct}%</span>} su {game.shop}
                        </>
                      )}
                    </span>
                  </a>
                  <button
                    onClick={() => {
                      onAdd({ itadId: game.itadId, title: game.title, coverUrl: game.coverUrl, priceCents: game.priceCents ?? undefined });
                      setOpen(false);
                    }}
                    aria-label={`Aggiungi ${game.title} alla wishlist`}
                    title="Aggiungi alla wishlist"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-panel-2 hover:bg-accent hover:text-night"
                  >
                    <PlusIcon className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
