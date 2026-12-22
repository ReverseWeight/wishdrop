import { formatEuro } from '../lib/money';
import type { HomeGame } from '../lib/types';
import { PlusIcon } from './Icons';

const players = new Intl.NumberFormat('it-IT');

interface Props {
  game: HomeGame;
  onAdd: (game: HomeGame) => void;
}

export default function DealCard({ game, onAdd }: Props) {
  return (
    <article className="relative flex w-60 shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-panel transition-transform hover:-translate-y-1 md:w-64">
      {/* The card opens the offer; the + button is outside the link, a button inside a link is not valid HTML. */}
      <a href={game.url ?? undefined} target="_blank" rel="noopener noreferrer" className="flex flex-1 flex-col">
        <div className="relative aspect-video bg-panel-2">
          {game.coverUrl && <img src={game.coverUrl} alt="" loading="lazy" className="size-full object-cover" />}
          {game.cutPct > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-night">-{game.cutPct}%</span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 px-4.5 pt-4 pb-5">
          <h3 className="line-clamp-2 text-[15px] font-semibold">{game.title}</h3>
          <div className="mt-auto flex items-baseline gap-2">
            <span className="font-display text-xl font-bold">{formatEuro(game.priceCents)}</span>
            {game.regularCents > game.priceCents && (
              <span className="text-[13px] text-muted line-through">{formatEuro(game.regularCents)}</span>
            )}
          </div>
          <div className="flex justify-between gap-2 text-xs text-muted">
            <span className="truncate">{game.shop}</span>
            {game.playersRecent !== null && <span className="shrink-0">{players.format(game.playersRecent)} giocatori</span>}
          </div>
        </div>
      </a>

      <button
        onClick={() => onAdd(game)}
        aria-label={`Aggiungi ${game.title} alla wishlist`}
        title="Aggiungi alla wishlist"
        className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full bg-night/80 text-ink backdrop-blur transition-colors hover:bg-accent hover:text-night"
      >
        <PlusIcon className="size-4" />
      </button>
    </article>
  );
}
