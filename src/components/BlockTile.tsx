import type { BlockColor } from '../engine/types';

interface BlockTileProps {
  color: BlockColor;
  gem?: boolean;
  size?: 'board' | 'tray';
  isGhost?: boolean;
  isValidGhost?: boolean;
  isClearingPreview?: boolean;
  isNewlyPlaced?: boolean;
}

export function BlockTile({
  color,
  gem = false,
  size = 'board',
  isGhost = false,
  isValidGhost = true,
  isClearingPreview = false,
  isNewlyPlaced = false,
}: BlockTileProps) {
  if (isGhost) {
    return (
      <div
        className={`w-full h-full rounded-[7px] transition-colors duration-75 ${
          isValidGhost ? `tile-${color} opacity-55` : ''
        }`}
        style={{
          backgroundColor: isValidGhost ? undefined : 'var(--ghost-invalid)',
          border: `2px dashed ${
            isValidGhost
              ? 'var(--ghost-valid-border)'
              : 'var(--ghost-invalid-border)'
          }`,
        }}
      />
    );
  }

  const sizeClass = size === 'tray' ? 'tile-tray' : 'tile-bevel';
  const stateClasses = [
    'w-full h-full relative flex items-center justify-center',
    sizeClass,
    `tile-${color}`,
    isClearingPreview ? 'tile-clearing-pulse' : '',
    isNewlyPlaced ? 'animate-tile-pop' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={stateClasses}>
      {gem && (
        <svg
          viewBox="0 0 24 24"
          className="w-[56%] h-[56%] relative z-10 drop-shadow-sm"
          aria-hidden="true"
        >
          <polygon
            points="12,2 21,9 12,22 3,9"
            fill="#ffffff"
            fillOpacity="0.92"
            stroke="#0f172a"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <polyline
            points="3,9 21,9"
            stroke="#0f172a"
            strokeOpacity="0.28"
            strokeWidth="1.1"
          />
          <polyline
            points="8,9 12,2 16,9 12,22 8,9"
            fill="none"
            stroke="#0f172a"
            strokeOpacity="0.24"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  );
}
