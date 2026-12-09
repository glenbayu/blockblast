import { BOARD_SIZE } from './gameEngine';
import type { GameState } from './types';

const GAME_STORAGE_KEY = 'blockblast_state_v1';
const PREFS_STORAGE_KEY = 'blockblast_prefs_v1';

export type ThemeMode = 'dark' | 'light';

export interface UserPrefs {
  theme: ThemeMode;
  muted: boolean;
}

const DEFAULT_PREFS: UserPrefs = {
  theme: 'dark',
  muted: false,
};

function isValidGameState(data: unknown): data is GameState {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<GameState>;
  if (obj.mode !== 'classic' && obj.mode !== 'adventure') return false;
  if (!Array.isArray(obj.board) || obj.board.length !== BOARD_SIZE) return false;
  if (!obj.board.every((row) => Array.isArray(row) && row.length === BOARD_SIZE)) {
    return false;
  }
  if (!Array.isArray(obj.tray) || obj.tray.length !== 3) return false;
  if (typeof obj.score !== 'number' || typeof obj.bestScore !== 'number') {
    return false;
  }
  if (
    obj.status !== 'playing' &&
    obj.status !== 'gameover' &&
    obj.status !== 'levelclear'
  ) {
    return false;
  }
  return true;
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing failures
  }
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private browsing failures
  }
}
