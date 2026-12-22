interface AwningProps {
  compact?: boolean;
}

/**
 * Full-width scalloped honey-yellow (#F4C44E) and cream (#FFFDF2) cafe awning
 * spanning 100% of the viewport width with rounded deep-cocoa outlines.
 * Adapts automatically to Cozy Night Mode via CSS variables.
 */
export function Awning({ compact = false }: AwningProps) {
  const height = compact ? 28 : 44;
  const stripeW = compact ? 52 : 68;
  const count = 32; // wide enough to span ultra-wide monitors seamlessly

  return (
    <div
      className="relative w-full overflow-hidden shrink-0 select-none pointer-events-none"
      style={{ height }}
      aria-hidden="true"
    >
      <div
        className="flex w-full"
        style={{ height: height - 2 }}
      >
        {Array.from({ length: count }).map((_, i) => {
          const isA = i % 2 === 0;
          return (
            <div
              key={i}
              className="flex-1 relative"
              style={{
                minWidth: stripeW * 0.72,
                height: '100%',
                backgroundColor: isA ? 'var(--cafe-awning-a)' : 'var(--cafe-awning-b)',
                borderRight: i < count - 1 ? '2px solid var(--cafe-ink)' : 'none',
                borderBottom: '3px solid var(--cafe-ink)',
                borderBottomLeftRadius: '999px',
                borderBottomRightRadius: '999px',
                boxShadow: 'inset 0 -4px 0 rgba(75, 52, 43, 0.1)',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
