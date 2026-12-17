import { useState, type FormEvent } from 'react';
import { formatEuro, isBelowTarget, parseEuro } from '../lib/money';
import type { WishlistItem } from '../lib/types';
import { EditIcon, TrashIcon } from './Icons';

interface Props {
  item: WishlistItem;
  selected: boolean;
  onSelect: () => void;
  onChangeTarget: (cents: number) => Promise<void>;
  onDelete: () => void;
}

export default function GameCard({ item, selected, onSelect, onChangeTarget, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState((item.targetPriceCents / 100).toFixed(2).replace('.', ','));
  const below = isBelowTarget(item);

  // How close the price is to the target, for the progress bar (100% = reached).
  const progress = item.priceCents ? Math.min(100, Math.round((item.targetPriceCents / item.priceCents) * 100)) : 0;

  async function save(e: FormEvent) {
    e.preventDefault();
    const cents = parseEuro(target);
    if (cents === null) return;
    await onChangeTarget(cents);
    setEditing(false);
  }

  return (
    <article className={`overflow-hidden rounded-3xl bg-panel ${below ? 'ring-2 ring-accent' : ''} ${selected ? 'outline-2 outline-offset-4 outline-info' : ''}`}>
      <button onClick={onSelect} className="block aspect-video w-full bg-panel-2" aria-label={`Metti in evidenza ${item.title}`}>
        {item.coverUrl && <img src={item.coverUrl} alt="" loading="lazy" className="size-full object-cover" />}
      </button>

      <div className="flex flex-col gap-2.5 px-4.5 pt-4 pb-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[15px] font-semibold">{item.title}</h3>
          {item.cutPct ? (
            <span className="text-xs font-bold text-accent">-{item.cutPct}%</span>
          ) : (
            <span className="text-xs text-muted">prezzo pieno</span>
          )}
        </div>

        <div className="flex justify-between text-[13px] text-muted">
          <span className={below ? 'font-bold text-accent' : 'font-semibold text-ink'}>
            {item.priceCents !== null ? formatEuro(item.priceCents) : '—'}
          </span>
          <span>soglia {formatEuro(item.targetPriceCents)}</span>
        </div>

        <div className="h-1.5 rounded-full bg-line" aria-hidden="true">
          <div className={`h-1.5 rounded-full ${below ? 'bg-accent' : 'bg-info'}`} style={{ width: `${progress}%` }} />
        </div>

        {editing ? (
          <form onSubmit={save} className="mt-1 flex gap-2">
            <label className="sr-only" htmlFor={`target-${item.id}`}>Nuova soglia in euro</label>
            <input
              id={`target-${item.id}`}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              inputMode="decimal"
              className="w-full min-w-0 rounded-xl border border-line bg-night px-3 py-2 text-sm"
            />
            <button className="rounded-xl bg-accent px-3 text-sm font-semibold text-night">Salva</button>
          </form>
        ) : (
          <div className="mt-1 flex gap-2">
            <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs text-muted hover:bg-panel-2 hover:text-ink">
              <EditIcon className="size-4" /> Soglia
            </button>
            <button onClick={onDelete} className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs text-muted hover:bg-panel-2 hover:text-ink">
              <TrashIcon className="size-4" /> Rimuovi
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
