import type { ChosenGame } from '../components/AddGameDialog';

// A logged-out user clicks + on the home page: we keep the game while they log in,
// then the wishlist page opens the add dialog with it. sessionStorage is cleared when the tab is closed.
const KEY = 'pendingGame';

export function savePendingGame(game: ChosenGame) {
  sessionStorage.setItem(KEY, JSON.stringify(game));
}

export function readPendingGame(): ChosenGame | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function clearPendingGame() {
  sessionStorage.removeItem(KEY);
}
