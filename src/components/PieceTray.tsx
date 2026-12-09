import type { PointerEvent as ReactPointerEvent } from 'react';
import { canPieceFitAnywhere } from '../engine/gameEngine';
import type { Board, TrayPiece } from '../engine/types';
import { BlockTile } from './BlockTile';

interface PieceTrayProps {
  board: Board;
  tray: TrayPiece[];
  activeDragUid: string | null;
  selectedUid: string | null;
  disabled: boolean;
  onStartDrag: (
    piece: TrayPiece,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => void;
  onSelectPiece: (piece: TrayPiece) => void;
}

export function PieceTray({
  board,
  tray,
  activeDragUid,
  selectedUid,
  disabled,
  onStartDrag,
  onSelectPiece,
}: PieceTrayProps) {
  return (
    <section
      aria-label="Available block pieces"
      className="w-full max-w-[460px] grid grid-cols-3 gap-2.5 sm:gap-3"
    >
      {tray.map((piece, idx) => {
        const isPlaced = piece.placed;
        const isBeingDragged = activeDragUid === piece.uid;
        const canFit = !isPlaced && canPieceFitAnywhere(board, piece.matrix);
        const isSelected = !isPlaced && selectedUid === piece.uid;
        const rows = piece.matrix.length;
        const cols = piece.matrix[0]?.length ?? 1;
        const maxDim = Math.max(rows, cols);
        const tilePx = maxDim >= 5 ? 14 : maxDim === 4 ? 17 : maxDim === 3 ? 21 : 24;

        return (
          <div
            key={piece.uid}
            className="relative h-[104px] sm:h-[116px] rounded-2xl flex items-center justify-center p-2 transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: isSelected
                ? '2px solid var(--accent)'
                : '1px solid var(--border-subtle)',
              touchAction: 'none',
            }}
          >
            {!isPlaced && (
              <button
                type="button"
                disabled={disabled}
                aria-label={`${piece.name} piece, key ${idx + 1}${
                  !canFit ? ', currently cannot fit on board' : ''
                }`}
                aria-pressed={isSelected}
                onPointerDown={(e) => {
                  if (disabled) return;
                  onStartDrag(piece, e);
                }}
                onClick={(e) => {
                  // Keyboard activation (detail === 0) or direct tap toggles selection
                  if (disabled) return;
                  if (e.detail === 0) {
                    onSelectPiece(piece);
                  }
                }}
                className={`w-full h-full flex items-center justify-center rounded-xl transition-opacity ${
                  isBeingDragged
                    ? 'opacity-0 pointer-events-none'
                    : canFit
                      ? 'opacity-100'
                      : 'opacity-40'
                }`}
                style={{ touchAction: 'none' }}
              >
                <div
                  className="grid gap-[2px]"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, ${tilePx}px)`,
                    gridTemplateRows: `repeat(${rows}, ${tilePx}px)`,
                  }}
                >
                  {piece.matrix.map((row, r) =>
                    row.map((val, c) => (
                      <div key={`${r}-${c}`} className="w-full h-full">
                        {val === 1 && (
                          <BlockTile color={piece.color} size="tray" />
                        )}
                      </div>
                    )),
                  )}
                </div>
              </button>
            )}

            {!isPlaced && (
              <span
                className="hidden sm:flex absolute bottom-1.5 right-2 text-[10px] font-bold pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              >
                {idx + 1}
              </span>
            )}
          </div>
        );
      })}
    </section>
  );
}
