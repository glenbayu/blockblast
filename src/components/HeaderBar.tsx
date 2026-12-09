import type { GameMode } from '../engine/types';
import type { ThemeMode } from '../engine/storage';

interface HeaderBarProps {
  mode: GameMode;
  theme: ThemeMode;
  muted: boolean;
  onModeChange: (mode: GameMode) => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onOpenHelp: () => void;
  onRequestRestart: () => void;
}

export function HeaderBar({
  mode,
  theme,
  muted,
  onModeChange,
  onToggleTheme,
  onToggleMute,
  onOpenHelp,
  onRequestRestart,
}: HeaderBarProps) {
  return (
    <header className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <div
          className="w-8 h-8 grid grid-cols-2 gap-0.5 p-1 rounded-lg shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
          aria-hidden="true"
        >
          <span className="rounded-[2px] tile-coral" />
          <span className="rounded-[2px] tile-amber" />
          <span className="rounded-[2px] tile-cyan" />
          <span className="rounded-[2px] tile-emerald" />
        </div>
        <h1 className="font-display font-bold text-xl sm:text-2xl tracking-tight leading-none">
          Block Blast
        </h1>
      </div>

      <nav
        aria-label="Game mode"
        className="flex items-center p-1 rounded-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => onModeChange('classic')}
          aria-pressed={mode === 'classic'}
          className="min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
          style={{
            backgroundColor:
              mode === 'classic' ? 'var(--accent)' : 'transparent',
            color:
              mode === 'classic'
                ? 'var(--accent-text)'
                : 'var(--text-secondary)',
          }}
        >
          Classic
        </button>
        <button
          type="button"
          onClick={() => onModeChange('adventure')}
          aria-pressed={mode === 'adventure'}
          className="min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
          style={{
            backgroundColor:
              mode === 'adventure' ? 'var(--accent)' : 'transparent',
            color:
              mode === 'adventure'
                ? 'var(--accent-text)'
                : 'var(--text-secondary)',
          }}
        >
          Adventure
        </button>
      </nav>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
          className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          }
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'dark' ? (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <line x1="12" y1="2" x2="12" y2="5" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="4.93" y1="4.93" x2="7.05" y2="7.05" />
              <line x1="16.95" y1="16.95" x2="19.07" y2="19.07" />
              <line x1="2" y1="12" x2="5" y2="12" />
              <line x1="19" y1="12" x2="22" y2="12" />
              <line x1="4.93" y1="19.07" x2="7.05" y2="16.95" />
              <line x1="16.95" y1="7.05" x2="19.07" y2="4.93" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="How to play and controls"
          title="How to play"
          className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors font-display font-bold text-base"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          ?
        </button>

        <button
          type="button"
          onClick={onRequestRestart}
          aria-label="Restart game"
          title="Restart (R)"
          className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
      </div>
    </header>
  );
}
