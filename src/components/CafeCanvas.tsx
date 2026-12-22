import { useEffect, useRef, useState } from 'react';
import type { BobaBuldakEngine } from '../game/engine';

interface CafeCanvasProps {
  engine: BobaBuldakEngine;
  bannerText: string | null;
  bannerSub: string | null;
  happyHourActive: boolean;
  happyHourLeft: number;
}

export function CafeCanvas({
  engine,
  bannerText,
  bannerSub,
  happyHourActive,
  happyHourLeft,
}: CafeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pointerCustomer, setPointerCustomer] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    engine.attachCanvas(canvas);
    const ro = new ResizeObserver(() => engine.resizeCanvas());
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      engine.attachCanvas(null);
    };
  }, [engine]);

  return (
    <div className="relative w-full h-[250px] lg:h-[268px] shrink-0 overflow-hidden border-b-[3px] border-[var(--cafe-ink)] bg-[var(--cafe-wall)]">
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${pointerCustomer ? 'cursor-pointer' : 'cursor-default'}`}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const hit = engine.handleCanvasMove(e.clientX - rect.left, e.clientY - rect.top);
          if (hit !== pointerCustomer) setPointerCustomer(hit);
        }}
        onPointerLeave={() => {
          engine.handleCanvasMove(-1, -1);
          setPointerCustomer(false);
        }}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          engine.handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top);
        }}
      />

      {/* Happy Hour active floating ribbon */}
      {happyHourActive && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none px-4 py-1 rounded-full border-2 border-[var(--cafe-ink)] font-display font-bold text-sm tracking-wide shadow-sm animate-happy-pulse whitespace-nowrap"
          style={{ backgroundColor: '#EC4C3B', color: '#FFFDF2' }}
        >
          🔥 HAPPY HOUR: 2X FIRE &amp; ICE! · {Math.ceil(happyHourLeft)}s
        </div>
      )}

      {/* Day Start / Event Banner */}
      {bannerText && !happyHourActive && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none px-5 py-1.5 rounded-2xl border-2 border-[var(--cafe-ink)] shadow-sm text-center animate-cafe-pop max-w-[90%]"
          style={{ backgroundColor: 'var(--cafe-card-elev)', color: 'var(--cafe-ink)' }}
        >
          <div className="font-display font-bold text-sm leading-tight">{bannerText}</div>
          {bannerSub && (
            <div className="text-[11px] font-semibold text-[var(--cafe-ink-soft)] leading-tight">
              {bannerSub}
            </div>
          )}
        </div>
      )}

      {/* Subtle click hint anchored on counter bottom-left */}
      <div
        className="absolute bottom-2 right-3 pointer-events-none text-[11px] font-bold opacity-80"
        style={{ color: 'var(--cafe-ink)' }}
      >
        Click a customer or tray item to serve
      </div>
    </div>
  );
}
