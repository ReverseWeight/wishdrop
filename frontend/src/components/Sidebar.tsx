import { BellIcon, HomeIcon, LogoIcon, LogoutIcon, TagIcon } from './Icons';

export type Filter = 'all' | 'below';

interface Props {
  filter: Filter;
  onFilter: (filter: Filter) => void;
  pushOn: boolean;
  onTogglePush: () => void;
  onLogout: () => void;
}

const base = 'flex size-12 items-center justify-center rounded-2xl transition-colors';
const idle = `${base} text-muted hover:bg-panel-2 hover:text-ink`;
const active = `${base} bg-panel-2 text-ink shadow-[inset_3px_0_0_var(--color-accent)]`;

export default function Sidebar({ filter, onFilter, pushOn, onTogglePush, onLogout }: Props) {
  return (
    <nav aria-label="Menu" className="flex shrink-0 items-center gap-3 rounded-[28px] bg-panel p-3 md:w-18 md:flex-col md:py-5">
      <div className="flex size-11 items-center justify-center rounded-2xl bg-accent text-night md:mb-5">
        <LogoIcon className="size-6" />
      </div>
      <button className={filter === 'all' ? active : idle} onClick={() => onFilter('all')} aria-label="Tutta la wishlist" title="Tutta la wishlist">
        <HomeIcon />
      </button>
      <button className={filter === 'below' ? active : idle} onClick={() => onFilter('below')} aria-label="Solo sotto soglia" title="Solo sotto soglia">
        <TagIcon />
      </button>
      <button
        className={pushOn ? `${base} text-accent hover:bg-panel-2` : idle}
        onClick={onTogglePush}
        aria-pressed={pushOn}
        aria-label={pushOn ? 'Disattiva notifiche' : 'Attiva notifiche'}
        title={pushOn ? 'Notifiche attive' : 'Attiva notifiche'}
      >
        <BellIcon />
      </button>
      <div className="flex-1" />
      <button className={idle} onClick={onLogout} aria-label="Esci" title="Esci">
        <LogoutIcon />
      </button>
    </nav>
  );
}
