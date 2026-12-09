import { COMBO_GRACE_MOVES, getDifficultyProfile } from '../engine/gameEngine';
import { ADVENTURE_LEVELS, getAdventureLevel } from '../engine/levels';
import type { GameMode } from '../engine/types';

interface ScoreHudProps {
  mode: GameMode;
  displayScore: number;
  bestScore: number;
  combo: number;
  movesSinceClear: number;
  levelId: number;
  gemsRemaining: number;
  gemsTarget: number;
  onOpenStagePicker: () => void;
}

export function ScoreHud({
  mode,
  displayScore,
  bestScore,
  combo,
  movesSinceClear,
  levelId,
  gemsRemaining,
  gemsTarget,
  onOpenStagePicker,
}: ScoreHudProps) {
  const level = getAdventureLevel(levelId);
  const graceRemaining = Math.max(0, COMBO_GRACE_MOVES - movesSinceClear);
  const difficulty = getDifficultyProfile(displayScore, mode, levelId);

  return (
    <section
      aria-label="Score and game status"
      className="w-full max-w-[460px] flex flex-col gap-2"
    >
      {mode === 'classic' ? (
        <div
          className="grid grid-cols-2 gap-3 px-4 py-2.5 rounded-2xl items-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 shrink-0"
              fill="currentColor"
              style={{ color: 'var(--accent)' }}
              aria-hidden="true"
            >
              <path d="M5 19h14v2H5v-2zm14-2H5L3 7l5 4 4-6 4 6 5-4-2 10z" />
            </svg>
            <div>
              <div
                className="text-xs font-semibold leading-none"
                style={{ color: 'var(--text-muted)' }}
              >
                Best
              </div>
              <div className="font-display font-bold text-lg sm:text-xl tabular-nums leading-tight mt-0.5">
                {bestScore.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div
              className="text-xs font-semibold leading-none"
              style={{ color: 'var(--text-muted)' }}
            >
              Score
            </div>
            <div className="font-display font-bold text-2xl sm:text-3xl tabular-nums leading-tight mt-0.5">
              {displayScore.toLocaleString()}
            </div>
          </div>
        </div>
      ) : (
        <div
          className="grid grid-cols-[1fr_auto_auto] gap-3 px-3.5 py-2.5 rounded-2xl items-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={onOpenStagePicker}
            className="min-h-[44px] text-left px-2.5 py-1.5 rounded-xl transition-colors flex flex-col justify-center"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span
              className="text-[11px] font-semibold leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Stage {level.id}/{ADVENTURE_LEVELS.length}
            </span>
            <span className="font-display font-bold text-sm sm:text-base leading-tight mt-0.5 truncate">
              {level.name}
            </span>
          </button>

          <div className="text-center px-2">
            <div
              className="text-[11px] font-semibold leading-none"
              style={{ color: 'var(--text-muted)' }}
            >
              Gems left
            </div>
            <div className="font-display font-bold text-lg sm:text-xl tabular-nums leading-tight mt-0.5 flex items-center justify-center gap-1">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 shrink-0"
                fill="#38bdf8"
                aria-hidden="true"
              >
                <polygon points="12,2 21,9 12,22 3,9" />
              </svg>
              <span>
                {gemsRemaining}/{gemsTarget}
              </span>
            </div>
          </div>

          <div className="text-right">
            <div
              className="text-[11px] font-semibold leading-none"
              style={{ color: 'var(--text-muted)' }}
            >
              Score
            </div>
            <div className="font-display font-bold text-lg sm:text-xl tabular-nums leading-tight mt-0.5">
              {displayScore.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      <div className="min-h-[24px] flex items-center justify-between gap-2 px-1">
        {combo >= 1 ? (
          <div className="flex items-center gap-2">
            <span
              className="font-display font-bold text-xs sm:text-sm px-2.5 py-0.5 rounded-md"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              Combo x{combo}
            </span>
            <div
              className="flex items-center gap-1"
              aria-label={`${graceRemaining} moves left to keep combo`}
              title={`${graceRemaining} moves left to keep combo`}
            >
              {Array.from({ length: COMBO_GRACE_MOVES }).map((_, idx) => (
                <span
                  key={idx}
                  className="w-2 h-2 rounded-full transition-opacity"
                  style={{
                    backgroundColor:
                      idx < graceRemaining
                        ? 'var(--accent)'
                        : 'var(--border-strong)',
                    opacity: idx < graceRemaining ? 1 : 0.45,
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <span
            className="text-xs font-medium truncate"
            style={{ color: 'var(--text-muted)' }}
          >
            {mode === 'adventure'
              ? level.subtitle
              : 'Clear full rows or columns to build combos'}
          </span>
        )}

        {mode === 'classic' && (
          <span
            className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={
              difficulty.nextThreshold !== null
                ? `Next difficulty at ${difficulty.nextThreshold.toLocaleString()} pts`
                : 'Maximum difficulty tier'
            }
          >
            {difficulty.label}
          </span>
        )}
      </div>
    </section>
  );
}
