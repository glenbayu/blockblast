import { getPieceDimensions } from '../engine/pieces';
import type { TrayPiece } from '../engine/types';
import { BlockTile } from './BlockTile';

export const TOUCH_DRAG_OFFSET_Y = 72;

export interface ActiveDragState {
  piece: TrayPiece;
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
  cellSize: number;
  cellGap: number;
}

interface DragOverlayProps {
  drag: ActiveDragState | null;
}

export function DragOverlay({ drag }: DragOverlayProps) {
  if (!drag) return null;

  const { rows, cols } = getPieceDimensions(drag.piece.matrix);
  const step = drag.cellSize + drag.cellGap;
  const totalWidth = cols * drag.cellSize + Math.max(0, cols - 1) * drag.cellGap;
  const totalHeight = rows * drag.cellSize + Math.max(0, rows - 1) * drag.cellGap;

  const offsetY = drag.pointerType === 'touch' ? TOUCH_DRAG_OFFSET_Y : 0;
  const left = drag.clientX - totalWidth / 2;
  const top = drag.clientY - offsetY - totalHeight / 2;

  return (
    <div
      className="fixed top-0 left-0 pointer-events-none z-50 drop-shadow-2xl"
      style={{
        width: `${totalWidth}px`,
        height: `${totalHeight}px`,
        transform: `translate3d(${left}px, ${top}px, 0) scale(1.03)`,
      }}
      aria-hidden="true"
    >
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${drag.cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${drag.cellSize}px)`,
          gap: `${step - drag.cellSize}px`,
        }}
      >
        {drag.piece.matrix.map((row, r) =>
          row.map((val, c) => (
            <div key={`${r}-${c}`} className="w-full h-full">
              {val === 1 && <BlockTile color={drag.piece.color} />}
            </div>
          )),
        )}
      </div>
    </div>
  );
}
