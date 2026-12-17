import { formatEuro, isBelowTarget } from '../lib/money';
import type { WishlistItem } from '../lib/types';
import { ArrowIcon } from './Icons';

const chip = 'rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[13px]';

export default function Hero({ item }: { item: WishlistItem }) {
  const below = isBelowTarget(item);

  return (
    <section className="relative min-h-[460px] overflow-hidden rounded-[32px] bg-panel-2" aria-label={`In evidenza: ${item.title}`}>
      {item.coverUrl && <img src={item.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/60 to-night/0" />

      <div className="absolute bottom-6 left-6 right-24 flex max-w-xl flex-col gap-4 md:bottom-10 md:left-10 md:right-32">
        {below && (
          <span className="self-start rounded-full bg-accent px-3 py-1.5 text-xs font-bold tracking-wider text-night">
            SOTTO LA TUA SOGLIA
          </span>
        )}
        <h1 className="font-display text-4xl leading-none font-bold uppercase md:text-6xl">{item.title}</h1>

        {item.priceCents !== null ? (
          <div className="flex flex-wrap items-baseline gap-3.5">
            <span className="font-display text-4xl font-bold md:text-5xl">{formatEuro(item.priceCents)}</span>
            {item.regularCents !== null && item.regularCents > item.priceCents && (
              <span className="text-lg text-muted line-through">{formatEuro(item.regularCents)}</span>
            )}
            {!!item.cutPct && <span className="font-bold text-accent">-{item.cutPct}%</span>}
          </div>
        ) : (
          <p className="text-muted">Prezzo in arrivo al prossimo controllo</p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <span className={chip}>Soglia {formatEuro(item.targetPriceCents)}</span>
          {item.shop && <span className={chip}>{item.shop}</span>}
        </div>
      </div>

      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Vai all'offerta su ${item.shop}`}
          className="absolute right-6 bottom-6 flex size-16 items-center justify-center rounded-full bg-accent text-night transition-transform hover:scale-105 md:right-10 md:bottom-10 md:size-18"
        >
          <ArrowIcon className="size-7" />
        </a>
      )}
    </section>
  );
}
