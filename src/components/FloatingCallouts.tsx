export interface FloatingCallout {
  id: string;
  label: string;
  sublabel?: string;
  xPercent: number;
  yPercent: number;
  tone: 'score' | 'combo' | 'allclear';
}

interface FloatingCalloutsProps {
  items: FloatingCallout[];
}

export function FloatingCallouts({ items }: FloatingCalloutsProps) {
  if (items.length === 0) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none z-30 overflow-hidden rounded-[14px]"
      aria-live="polite"
    >
      {items.map((item) => {
        const toneColor =
          item.tone === 'allclear'
            ? '#fde047'
            : item.tone === 'combo'
              ? '#fb923c'
              : '#ffffff';

        return (
          <div
            key={item.id}
            className="absolute animate-callout-float text-center select-none"
            style={{
              left: `${item.xPercent}%`,
              top: `${item.yPercent}%`,
              color: toneColor,
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div className="font-display font-bold text-lg sm:text-xl leading-none tracking-tight whitespace-nowrap">
              {item.label}
            </div>
            {item.sublabel && (
              <div className="font-display font-semibold text-xs sm:text-sm leading-tight mt-0.5 whitespace-nowrap text-amber-200">
                {item.sublabel}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
