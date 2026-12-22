import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { isBelowTarget } from '../lib/money';
import { disablePush, enablePush, isPushOn, pushSupported } from '../lib/push';
import type { WishlistItem } from '../lib/types';
import { useLiveUpdates, type PriceUpdate } from '../hooks/useLiveUpdates';
import NavMenu, { type Filter } from '../components/NavMenu';
import Hero from '../components/Hero';
import PriceChart from '../components/PriceChart';
import GameCard from '../components/GameCard';
import AddGameDialog from '../components/AddGameDialog';
import { clearPendingGame, readPendingGame } from '../lib/pendingGame';
import { PlusIcon } from '../components/Icons';

const timeFormat = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // A game chosen on the home page before logging in opens the add dialog right away.
  const [chosen, setChosen] = useState(readPendingGame);
  const [adding, setAdding] = useState(chosen !== null);
  useEffect(clearPendingGame, []);

  function closeDialog() {
    setAdding(false);
    setChosen(null);
  }
  const [pushOn, setPushOn] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api<WishlistItem[]>('/wishlist')
      .then(setItems)
      .finally(() => setLoading(false));
    isPushOn().then(setPushOn);
  }, []);

  // New price from the server: update only the matching card.
  const live = useLiveUpdates((update: PriceUpdate) => {
    setItems((list) =>
      list.map((item) =>
        item.id === update.itemId
          ? { ...item, ...update, id: item.id, lastCheckedAt: new Date().toISOString() }
          : item,
      ),
    );
  });

  const belowCount = items.filter(isBelowTarget).length;
  const visible = filter === 'below' ? items.filter(isBelowTarget) : items;

  // Hero: the game the user clicked, otherwise the biggest discount under target, otherwise the newest.
  const featured = useMemo(() => {
    const clicked = items.find((i) => i.id === selectedId);
    if (clicked) return clicked;
    const below = items.filter(isBelowTarget).sort((a, b) => (b.cutPct ?? 0) - (a.cutPct ?? 0));
    return below[0] ?? items[0] ?? null;
  }, [items, selectedId]);

  const lastCheck = items
    .map((i) => i.lastCheckedAt)
    .filter((d): d is string => d !== null)
    .sort()
    .at(-1);

  async function changeTarget(item: WishlistItem, cents: number) {
    const updated = await api<WishlistItem>(`/wishlist/${item.id}`, { method: 'PATCH', body: { targetPriceCents: cents } });
    setItems((list) => list.map((i) => (i.id === item.id ? updated : i)));
  }

  async function remove(item: WishlistItem) {
    if (!window.confirm(`Rimuovere ${item.title} dalla wishlist?`)) return;
    await api(`/wishlist/${item.id}`, { method: 'DELETE' });
    setItems((list) => list.filter((i) => i.id !== item.id));
  }

  async function togglePush() {
    if (!pushSupported()) {
      setMessage('Questo browser non supporta le notifiche push. Su iPhone installa prima l’app nella schermata Home.');
      return;
    }
    try {
      if (pushOn) await disablePush();
      else await enablePush();
      setPushOn(!pushOn);
      setMessage(pushOn ? 'Notifiche disattivate' : 'Notifiche attive: ti avviso quando un gioco scende sotto soglia');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Impossibile attivare le notifiche');
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-6 p-4 md:p-6">
      <main className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-4">
          <NavMenu page="wishlist" loggedIn filter={filter} onFilter={setFilter} pushOn={pushOn} onTogglePush={togglePush} onLogout={logout} />
          <span className="font-display text-2xl font-bold">
            Wish<span className="text-accent">Drop</span>
          </span>
          <div className="flex flex-1 items-center justify-end gap-3">
            <button onClick={() => setAdding(true)} className="flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-night">
              <PlusIcon className="size-4" /> Aggiungi gioco
            </button>
            <span className="hidden h-11 items-center rounded-full bg-panel px-5 text-sm font-semibold sm:flex">{user?.email}</span>
          </div>
        </header>

        {message && (
          <p role="status" className="rounded-2xl bg-panel px-5 py-3 text-sm text-muted">
            {message}
          </p>
        )}

        {loading ? (
          <p className="text-muted">Caricamento…</p>
        ) : !featured ? (
          <section className="flex flex-col items-start gap-4 rounded-[32px] bg-panel p-10">
            <h1 className="font-display text-3xl font-bold">La tua wishlist è vuota</h1>
            <p className="text-muted">Aggiungi un gioco e una soglia di prezzo: ti avvisiamo quando ci scende sotto.</p>
            <button onClick={() => setAdding(true)} className="rounded-full bg-accent px-5 py-3 font-semibold text-night">
              Aggiungi il primo gioco
            </button>
          </section>
        ) : (
          <>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <Hero item={featured} />
              <aside className="flex flex-col gap-6">
                <PriceChart item={featured} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-3xl bg-panel p-5">
                    <div className="font-display text-3xl font-bold">{items.length}</div>
                    <div className="text-[13px] text-muted">giochi seguiti</div>
                  </div>
                  <div className="rounded-3xl bg-panel p-5">
                    <div className="font-display text-3xl font-bold text-accent">{belowCount}</div>
                    <div className="text-[13px] text-muted">sotto soglia</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-3xl bg-panel p-5 text-[13px] text-muted">
                  <span className={`size-2.5 rounded-full ${live ? 'bg-emerald-400' : 'bg-muted'}`} aria-hidden="true" />
                  {live ? 'Prezzi live attivi' : 'Prezzi live non connessi'}
                  {lastCheck && `, ultimo controllo alle ${timeFormat.format(new Date(lastCheck))}`}
                </div>
              </aside>
            </div>

            <section aria-labelledby="list-title" className="flex flex-col gap-4">
              <h2 id="list-title" className="font-display text-2xl font-semibold">
                {filter === 'below' ? 'Sotto la tua soglia' : 'La tua wishlist'}
              </h2>
              {visible.length === 0 ? (
                <p className="text-muted">Nessun gioco sotto soglia, per ora.</p>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
                  {visible.map((item) => (
                    <GameCard
                      key={item.id}
                      item={item}
                      selected={featured.id === item.id}
                      onSelect={() => setSelectedId(item.id)}
                      onChangeTarget={(cents) => changeTarget(item, cents)}
                      onDelete={() => remove(item)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {adding && (
        <AddGameDialog
          game={chosen ?? undefined}
          onClose={closeDialog}
          onAdded={(item) => {
            setItems((list) => [item, ...list]);
            setSelectedId(item.id);
            closeDialog();
          }}
        />
      )}
    </div>
  );
}
