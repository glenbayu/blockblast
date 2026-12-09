import type { RefObject } from 'react';
import { BOARD_SIZE } from '../engine/gameEngine';
import type {
  BlockColor,
  Board,
  GridCoord,
  PlacementPreview,
} from '../engine/types';
import { BlockTile } from './BlockTile';
import { FloatingCallouts, type FloatingCallout } from './FloatingCallouts';
import { FxCanvas, type FxCanvasHandle } from './FxCanvas';

interface GameBoardProps {
  board: Board;
  boardRef: RefObject<HTMLDivElement | null>;
  fxRef: RefObject<FxCanvasHandle | null>;
  callouts: FloatingCallout[];
  preview: PlacementPreview | null;
  previewColor: BlockColor | null;
  newlyPlacedKeys: Set<string>;
  shakeActive: boolean;
  hasSelectedPiece: boolean;
  keyboardCursor: GridCoord | null;
  onCellClick: (row: number, col: number) => void;
  onCellHover: (row: number, col: number) => void;
  onBoardLeave: () => void;
}

export function GameBoard({
  board,
  boardRef,
  fxRef,
  callouts,
  preview,
  previewColor,
  newlyPlacedKeys,
  shakeActive,
  hasSelectedPiece,
  keyboardCursor,
  onCellClick,
  onCellHover,
  onBoardLeave,
}: GameBoardProps) {
  const ghostKeys = new Set<string>();
  if (preview) {
    for (const cell of preview.cells) {
      if (
        cell.r >= 0 &&
        cell.r < BOARD_SIZE &&
        cell.c >= 0 &&
        cell.c < BOARD_SIZE
      ) {
        ghostKeys.add(`${cell.r}-${cell.c}`);
      }
    }
  }

  const clearingRowSet = new Set(preview?.clearingRows ?? []);
  const clearingColSet = new Set(preview?.clearingCols ?? []);

  return (
    <div
      className={`relative w-full max-w-[min(92vw,440px)] aspect-square p-2.5 sm:p-3 rounded-2xl select-none ${
        shakeActive ? 'animate-board-shake' : ''
      }`}
      style={{
        backgroundColor: 'var(--bg-board)',
        border: '2px solid var(--border-subtle)',
        boxShadow: 'var(--board-shadow)',
        touchAction: 'none',
      }}
      onPointerLeave={onBoardLeave}
    >
      <div
        ref={boardRef}
        role="grid"
        aria-label="8 by 8 Block Blast board"
        className="relative w-full h-full grid grid-cols-8 grid-rows-8 gap-1 sm:gap-1.5"
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const key = `${r}-${c}`;
            const isGhost = ghostKeys.has(key);
            const isClearingLine =
              clearingRowSet.has(r) || clearingColSet.has(c);
            const isKeyboardAnchor =
              keyboardCursor?.r === r && keyboardCursor?.c === c;

            return (
              <div
                key={key}
                role="gridcell"
                aria-label={`Row ${r + 1} Column ${c + 1}${
                  cell ? `, filled${cell.gem ? ' with gem' : ''}` : ', empty'
                }`}
                onPointerEnter={() => {
                  if (hasSelectedPiece) onCellHover(r, c);
                }}
                onClick={() => {
                  if (hasSelectedPiece) onCellClick(r, c);
                }}
                className={`relative rounded-[7px] overflow-hidden ${
                  hasSelectedPiece ? 'cursor-pointer' : ''
                }`}
                style={{
                  backgroundColor: isClearingLine && !cell
                    ? 'var(--clear-highlight)'
                    : 'var(--bg-cell)',
                  boxShadow: isKeyboardAnchor
                    ? 'inset 0 0 0 2px var(--focus-ring)'
                    : 'inset 0 2px 4px rgba(0, 0, 0, 0.22)',
                }}
              >
                {cell && (
                  <BlockTile
                    color={cell.color}
                    gem={cell.gem}
                    isClearingPreview={isClearingLine}
                    isNewlyPlaced={newlyPlacedKeys.has(key)}
                  />
                )}
                {!cell && isGhost && preview && previewColor && (
                  <BlockTile
                    color={previewColor}
                    isGhost
                    isValidGhost={preview.valid}
                  />
                )}
              </div>
            );
          }),
        )}

        <FxCanvas ref={fxRef} />
        <FloatingCallouts items={callouts} />
      </div>
    </div>
  );
}
