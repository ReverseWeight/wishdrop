import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BellIcon, HeartIcon, HomeIcon, LogoIcon, LogoutIcon, TagIcon } from './Icons';

export type Filter = 'all' | 'below';

interface Props {
  page: 'home' | 'wishlist';
  loggedIn: boolean;
  // Only on the wishlist page.
  filter?: Filter;
  onFilter?: (filter: Filter) => void;
  pushOn?: boolean;
  onTogglePush?: () => void;
  onLogout?: () => void;
}

interface Entry {
  label: string;
  icon: ReactNode;
  active?: boolean;
  href?: string;
  onClick?: () => void;
}

// Menu hidden in the logo. On a computer the icons open in a row when the mouse is on the logo,
// on a phone a tap on the logo opens a list with icons and names.
export default function NavMenu({ page, loggedIn, filter, onFilter, pushOn, onTogglePush, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside the menu or pressing Esc.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const entries: Entry[] = [
    { label: 'Home con le offerte', icon: <HomeIcon />, href: '#/', active: page === 'home' },
    page === 'wishlist' && onFilter
      ? { label: 'Tutta la wishlist', icon: <HeartIcon />, onClick: () => onFilter('all'), active: filter === 'all' }
      : { label: loggedIn ? 'La mia wishlist' : 'Accedi', icon: <HeartIcon />, href: '#/wishlist' },
  ];
  if (page === 'wishlist' && onFilter) {
    entries.push({ label: 'Solo sotto soglia', icon: <TagIcon />, onClick: () => onFilter('below'), active: filter === 'below' });
  }
  if (onTogglePush) {
    entries.push({ label: pushOn ? 'Disattiva notifiche' : 'Attiva notifiche', icon: <BellIcon />, onClick: onTogglePush, active: pushOn });
  }
  if (loggedIn && onLogout) {
    entries.push({ label: 'Esci', icon: <LogoutIcon />, onClick: onLogout });
  }

  function item(entry: Entry) {
    const style = `flex h-11 items-center gap-3 rounded-2xl px-3 text-sm transition-colors md:w-11 md:justify-center md:px-0 ${
      entry.active ? 'bg-panel-2 text-accent' : 'text-muted hover:bg-panel-2 hover:text-ink'
    }`;
    const content = (
      <>
        {entry.icon}
        {/* The name is written only in the phone list; on a computer it is the tooltip. */}
        <span className="md:sr-only">{entry.label}</span>
      </>
    );
    const close = () => setOpen(false);
    return (
      <li key={entry.label}>
        {entry.href ? (
          <a href={entry.href} className={style} title={entry.label} onClick={close}>
            {content}
          </a>
        ) : (
          <button
            className={`${style} w-full`}
            title={entry.label}
            aria-pressed={entry.active}
            onClick={() => {
              entry.onClick?.();
              close();
            }}
          >
            {content}
          </button>
        )}
      </li>
    );
  }

  return (
    <div ref={menuRef} className="group relative flex items-center gap-2">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="nav-menu"
        aria-label="Menu"
        className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-night transition-transform group-hover:scale-105"
      >
        <LogoIcon className="size-6" />
      </button>

      {/* Phone: list under the logo. Computer: row next to the logo, open on hover or click. */}
      <nav aria-label="Menu principale">
        <ul
          id="nav-menu"
          className={`absolute top-14 left-0 z-20 w-60 flex-col gap-1 rounded-3xl bg-panel p-2 shadow-2xl ${open ? 'flex' : 'hidden'}
            md:static md:flex md:w-auto md:flex-row md:overflow-hidden md:rounded-2xl md:p-1 md:shadow-none md:transition-all md:duration-300
            ${open ? 'md:max-w-96 md:opacity-100' : 'md:pointer-events-none md:max-w-0 md:p-0 md:opacity-0'}
            md:group-focus-within:pointer-events-auto md:group-focus-within:max-w-96 md:group-focus-within:p-1 md:group-focus-within:opacity-100
            md:group-hover:pointer-events-auto md:group-hover:max-w-96 md:group-hover:p-1 md:group-hover:opacity-100`}
        >
          {entries.map(item)}
        </ul>
      </nav>
    </div>
  );
}
