import { useEffect, type ReactNode } from 'react';
import { ADVENTURE_LEVELS, getAdventureLevel } from '../engine/levels';
import type { GameMode } from '../engine/types';

interface ModalShellProps {
  open: boolean;
  titleId: string;
  onClose?: () => void;
  children: ReactNode;
}

function ModalShell({ open, titleId, onClose, children }: ModalShellProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--modal-backdrop)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[380px] rounded-2xl p-5 sm:p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

interface GameOverModalProps {
  open: boolean;
  mode: GameMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  linesClearedTotal: number;
  maxCombo: number;
  onPlayAgain: () => void;
  onInspectBoard: () => void;
}

export function GameOverModal({
  open,
  mode,
  score,
  bestScore,
  isNewBest,
  linesClearedTotal,
  maxCombo,
  onPlayAgain,
  onInspectBoard,
}: GameOverModalProps) {
  return (
    <ModalShell open={open} titleId="gameover-title" onClose={onInspectBoard}>
      <div className="text-center">
        {isNewBest && mode === 'classic' && (
          <span
            className="inline-block text-xs font-bold px-2.5 py-1 rounded-md mb-2"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            New Best Score
          </span>
        )}
        <h2
          id="gameover-title"
          className="font-display font-bold text-2xl sm:text-3xl"
        >
          No Moves Left
        </h2>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {mode === 'classic'
            ? 'Final score from this run'
            : 'Stage ended before clearing all gems'}
        </p>

        <div
          className="mt-4 py-4 px-3 rounded-xl"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            className="text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Score
          </div>
          <div className="font-display font-bold text-4xl tabular-nums mt-0.5">
            {score.toLocaleString()}
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)] text-center">
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Best
              </div>
              <div className="font-display font-bold text-sm tabular-nums">
                {bestScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Lines
              </div>
              <div className="font-display font-bold text-sm tabular-nums">
                {linesClearedTotal}
              </div>
            </div>
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Max Combo
              </div>
              <div className="font-display font-bold text-sm tabular-nums">
                {maxCombo > 0 ? `x${maxCombo}` : 'None'}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[44px] w-full rounded-xl font-display font-bold text-base transition-opacity hover:opacity-95"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onInspectBoard}
            className="min-h-[44px] w-full rounded-xl font-semibold text-sm transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Inspect Board
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

interface LevelClearModalProps {
  open: boolean;
  levelId: number;
  hasNextLevel: boolean;
  score: number;
  linesClearedTotal: number;
  onNextStage: () => void;
  onReplayStage: () => void;
  onSwitchClassic: () => void;
}

export function LevelClearModal({
  open,
  levelId,
  hasNextLevel,
  score,
  linesClearedTotal,
  onNextStage,
  onReplayStage,
  onSwitchClassic,
}: LevelClearModalProps) {
  const level = getAdventureLevel(levelId);

  return (
    <ModalShell open={open} titleId="levelclear-title">
      <div className="text-center">
        <span
          className="inline-block text-xs font-bold px-2.5 py-1 rounded-md mb-2"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          Stage {level.id} Cleared
        </span>
        <h2
          id="levelclear-title"
          className="font-display font-bold text-2xl sm:text-3xl"
        >
          {level.name}
        </h2>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {hasNextLevel
            ? 'All target gems cleared. Ready for the next stage.'
            : 'You cleared all 8 Adventure stages.'}
        </p>

        <div
          className="grid grid-cols-2 gap-3 mt-4 p-3.5 rounded-xl"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Stage Score
            </div>
            <div className="font-display font-bold text-2xl tabular-nums">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Lines Cleared
            </div>
            <div className="font-display font-bold text-2xl tabular-nums">
              {linesClearedTotal}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {hasNextLevel ? (
            <button
              type="button"
              onClick={onNextStage}
              className="min-h-[44px] w-full rounded-xl font-display font-bold text-base"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              Next Stage
            </button>
          ) : (
            <button
              type="button"
              onClick={onSwitchClassic}
              className="min-h-[44px] w-full rounded-xl font-display font-bold text-base"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              Play Classic Mode
            </button>
          )}
          <button
            type="button"
            onClick={onReplayStage}
            className="min-h-[44px] w-full rounded-xl font-semibold text-sm"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Replay Stage
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

interface StagePickerModalProps {
  open: boolean;
  currentLevelId: number;
  completedLevels: number[];
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

export function StagePickerModal({
  open,
  currentLevelId,
  completedLevels,
  onSelectLevel,
  onClose,
}: StagePickerModalProps) {
  return (
    <ModalShell open={open} titleId="stagepicker-title" onClose={onClose}>
      <div className="flex items-center justify-between mb-3">
        <h2 id="stagepicker-title" className="font-display font-bold text-xl">
          Adventure Stages
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close stage picker"
          className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          X
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {ADVENTURE_LEVELS.map((lvl) => {
          const isCurrent = lvl.id === currentLevelId;
          const isCompleted = completedLevels.includes(lvl.id);
          const gemCount = lvl.presetCells.filter((p) => p.gem).length;

          return (
            <button
              key={lvl.id}
              type="button"
              onClick={() => onSelectLevel(lvl.id)}
              className="min-h-[64px] p-2.5 rounded-xl text-left transition-colors flex flex-col justify-between"
              style={{
                backgroundColor: isCurrent
                  ? 'var(--accent)'
                  : 'var(--bg-surface-alt)',
                color: isCurrent ? 'var(--accent-text)' : 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold">Stage {lvl.id}</span>
                {isCompleted && (
                  <span
                    className="text-[11px] font-bold px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: isCurrent
                        ? 'rgba(0,0,0,0.18)'
                        : 'var(--bg-surface)',
                    }}
                  >
                    Done
                  </span>
                )}
              </div>
              <div className="font-display font-bold text-sm leading-tight mt-1">
                {lvl.name}
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                {gemCount} gems
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  return (
    <ModalShell open={open} titleId="help-title" onClose={onClose}>
      <div className="flex items-center justify-between mb-3">
        <h2 id="help-title" className="font-display font-bold text-xl">
          How to Play
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close help"
          className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          X
        </button>
      </div>

      <div
        className="space-y-3 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        <p>
          Place the 3 blocks from your tray onto the 8x8 board. Complete full
          horizontal rows or vertical columns to clear them and score points.
        </p>
        <p>
          <strong>Combos:</strong> Clear a line within 3 placements of your last
          clear to extend your combo multiplier. Clearing the entire board awards
          a +300 All Clear bonus.
        </p>
        <p>
          <strong>Adventure Mode:</strong> Break all diamond-marked gem blocks
          across 8 handcrafted stages.
        </p>
        <p>
          <strong>Difficulty Progression:</strong> Classic mode opens with
          easy clear-friendly blocks and introduces harder shapes at 400,
          1,200, and 2,500 points.
        </p>

        <div
          className="p-3 rounded-xl space-y-1.5 text-xs"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="font-bold text-sm mb-1">Controls</div>
          <div>Drag and drop: pointer or touch (lifted above finger)</div>
          <div>Tap/Click: select a piece, then click a board cell</div>
          <div>Keys 1, 2, 3: select tray piece</div>
          <div>Arrows or WASD: move board cursor</div>
          <div>Enter or Space: place selected piece</div>
          <div>M: mute audio | R: restart | Escape: cancel</div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-4 min-h-[44px] w-full rounded-xl font-display font-bold text-base"
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-text)',
        }}
      >
        Back to Game
      </button>
    </ModalShell>
  );
}

interface RestartConfirmModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RestartConfirmModal({
  open,
  onConfirm,
  onCancel,
}: RestartConfirmModalProps) {
  return (
    <ModalShell open={open} titleId="restart-title" onClose={onCancel}>
      <h2 id="restart-title" className="font-display font-bold text-xl">
        Restart Run?
      </h2>
      <p
        className="text-sm mt-1.5"
        style={{ color: 'var(--text-secondary)' }}
      >
        Your current board and score will be reset. Your best score is saved.
      </p>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] rounded-xl font-semibold text-sm"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          Keep Playing
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[44px] rounded-xl font-display font-bold text-sm"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          Restart
        </button>
      </div>
    </ModalShell>
  );
}
