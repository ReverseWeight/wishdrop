import { formatEuro } from '../lib/money';
import type { HomeGame } from '../lib/types';
import { ArrowIcon, PlusIcon } from './Icons';

const chip = 'rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[13px]';
const players = new Intl.NumberFormat('it-IT');

// Big banner at the top of the home page: one famous game at its lowest price.
export default function FeaturedDeal({ game, onAdd }: { game: HomeGame; onAdd: (game: HomeGame) => void }) {
  return (
    <section className="relative min-h-[420px] overflow-hidden rounded-[32px] bg-panel-2" aria-label={`Offerta in evidenza: ${game.title}`}>
      {game.coverUrl && <img src={game.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/60 to-night/0" />

      <div className="absolute bottom-6 left-6 right-24 flex max-w-xl flex-col gap-4 md:bottom-10 md:left-10 md:right-32">
        <span className="self-start rounded-full bg-accent px-3 py-1.5 text-xs font-bold tracking-wider text-night">OFFERTA DEL MOMENTO</span>
        <h1 className="font-display text-4xl leading-none font-bold uppercase md:text-6xl">{game.title}</h1>
        <div className="flex flex-wrap items-baseline gap-3.5">
          <span className="font-display text-4xl font-bold md:text-5xl">{formatEuro(game.priceCents)}</span>
          {game.regularCents > game.priceCents && <span className="text-lg text-muted line-through">{formatEuro(game.regularCents)}</span>}
          <span className="font-bold text-accent">-{game.cutPct}%</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <span className={chip}>{game.shop}</span>
          {game.playersRecent !== null && <span className={chip}>{players.format(game.playersRecent)} giocatori</span>}
        </div>
        <button onClick={() => onAdd(game)} className="flex h-11 items-center gap-2 self-start rounded-full bg-ink px-5 text-sm font-semibold text-night hover:bg-white">
          <PlusIcon className="size-4" /> Aggiungi alla wishlist
        </button>
      </div>

      {game.url && (
        <a
          href={game.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Vai all'offerta su ${game.shop}`}
          className="absolute right-6 bottom-6 flex size-16 items-center justify-center rounded-full bg-accent text-night transition-transform hover:scale-105 md:right-10 md:bottom-10 md:size-18"
        >
          <ArrowIcon className="size-7" />
        </a>
      )}
    </section>
  );
}
