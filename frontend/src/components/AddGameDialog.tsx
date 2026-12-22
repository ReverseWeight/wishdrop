import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { formatEuro, parseEuro } from '../lib/money';
import type { GameSearchResult, WishlistItem } from '../lib/types';

// Names as IsThereAnyDeal writes them. Empty selection = every shop.
const SHOPS = ['Steam', 'Epic Game Store', 'GOG', 'Humble Store', 'Fanatical', 'GamersGate'];

// A game chosen outside the dialog (from the home page), with its current price if we know it.
export interface ChosenGame extends GameSearchResult {
  priceCents?: number;
}

interface Props {
  game?: ChosenGame;
  onClose: () => void;
  onAdded: (item: WishlistItem) => void;
}

export default function AddGameDialog({ game, onClose, onAdded }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<GameSearchResult[]>([]);
  const [picked, setPicked] = useState<ChosenGame | null>(game ?? null);
  // With a known price we suggest it as target: the user is warned as soon as it goes lower.
  const [target, setTarget] = useState(game?.priceCents ? (game.priceCents / 100).toFixed(2).replace('.', ',') : '');
  const [shops, setShops] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => dialog.current?.showModal(), []);

  // Wait 400 ms after the last key press before searching (debounce).
  useEffect(() => {
    setError('');
    setSearched(false);
    if (search.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api<GameSearchResult[]>(`/games/search?q=${encodeURIComponent(search.trim())}`)
        .then((list) => {
          setResults(list);
          setSearched(true);
        })
        .catch(() => setError('Ricerca non disponibile, riprova'));
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  function toggleShop(shop: string) {
    setShops((list) => (list.includes(shop) ? list.filter((s) => s !== shop) : [...list, shop]));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const cents = parseEuro(target);
    if (!picked || cents === null) {
      setError('Inserisci una soglia valida, per esempio 14,99');
      return;
    }
    setSaving(true);
    try {
      const item = await api<WishlistItem>('/wishlist', {
        method: 'POST',
        body: { itadId: picked.itadId, targetPriceCents: cents, shops },
      });
      onAdded(item);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setError('Questo gioco è già nella tua wishlist');
      else setError(err instanceof ApiError ? err.message : 'Errore di rete');
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} className="m-auto w-[min(560px,92vw)] rounded-[28px] bg-panel p-0 text-ink backdrop:bg-night/80">
      <div className="flex flex-col gap-5 p-7">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">Aggiungi un gioco</h2>
          <button onClick={onClose} className="rounded-xl px-3 py-1.5 text-sm text-muted hover:bg-panel-2">Chiudi</button>
        </div>

        {!picked ? (
          <>
            <label className="flex flex-col gap-2 text-sm">
              Titolo
              <input
                autoFocus
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Es. Hollow Knight"
                className="h-11 rounded-2xl border border-line bg-night px-4"
              />
            </label>
            {searched && results.length === 0 && (
              <p className="text-sm text-muted">Nessun gioco trovato. Prova col titolo completo, es. “Grand Theft Auto V” invece di “gta”.</p>
            )}
            <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
              {results.map((game) => (
                <li key={game.itadId}>
                  <button onClick={() => setPicked(game)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-panel-2">
                    <div className="h-12 w-24 shrink-0 overflow-hidden rounded-lg bg-panel-2">
                      {game.coverUrl && <img src={game.coverUrl} alt="" className="size-full object-cover" />}
                    </div>
                    <span className="font-semibold">{game.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <p>
              <span className="text-muted">Gioco: </span>
              <strong>{picked.title}</strong>{' '}
              <button type="button" onClick={() => setPicked(null)} className="text-sm text-info underline">cambia</button>
            </p>
            {picked.priceCents !== undefined && (
              <p className="-mt-2 text-sm text-muted">Adesso costa {formatEuro(picked.priceCents)}: scegli il prezzo sotto il quale vuoi l'avviso.</p>
            )}
            <label className="flex flex-col gap-2 text-sm">
              Avvisami sotto (euro)
              <input
                autoFocus
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                inputMode="decimal"
                placeholder="14,99"
                className="h-11 rounded-2xl border border-line bg-night px-4"
              />
            </label>
            <fieldset className="flex flex-col gap-2 text-sm">
              <legend className="mb-2">Negozi (nessuno selezionato = tutti)</legend>
              <div className="flex flex-wrap gap-2">
                {SHOPS.map((shop) => (
                  <label key={shop} className={`cursor-pointer rounded-full border px-3.5 py-2 ${shops.includes(shop) ? 'border-accent text-ink' : 'border-line text-muted'}`}>
                    <input type="checkbox" className="sr-only" checked={shops.includes(shop)} onChange={() => toggleShop(shop)} />
                    {shop}
                  </label>
                ))}
              </div>
            </fieldset>
            <button disabled={saving} className="h-12 rounded-2xl bg-accent font-semibold text-night disabled:opacity-60">
              {saving ? 'Salvataggio…' : 'Aggiungi alla wishlist'}
            </button>
          </form>
        )}

        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      </div>
    </dialog>
  );
}
