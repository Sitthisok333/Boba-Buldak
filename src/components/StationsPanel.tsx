import { useEffect, useRef } from 'react';
import { Flame, Lock, Snowflake, Sparkles, Trash2, X } from 'lucide-react';
import {
  SAUCES,
  SINKERS,
  SNACKS,
  TEAS,
  TOPPINGS,
  getSnack,
  getUnlocked,
} from '../game/catalog';
import type { BobaBuldakEngine } from '../game/engine';
import type { EngineSnapshot, SaveData } from '../game/types';
import { BobaCupSvg, BuldakBowlSvg, RecipeIcon, SnackSvg, formatRecipeLabel } from './FoodIcons';

interface StationsPanelProps {
  engine: BobaBuldakEngine;
  snap: EngineSnapshot;
  save: SaveData;
}

const RING_RADIUS = 26;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

export function StationsPanel({ engine, snap, save }: StationsPanelProps) {
  const isEndless = snap.mode === 'endless';
  const effDay = isEndless ? 15 : snap.day;

  const pourFillRef = useRef<HTMLDivElement | null>(null);
  const pourMarkerRef = useRef<HTMLDivElement | null>(null);
  const pourLabelRef = useRef<HTMLSpanElement | null>(null);
  const boilCircleRef = useRef<SVGCircleElement | null>(null);
  const boilLabelRef = useRef<HTMLSpanElement | null>(null);
  const basketCircle0Ref = useRef<SVGCircleElement | null>(null);
  const basketLabel0Ref = useRef<HTMLSpanElement | null>(null);
  const basketCircle1Ref = useRef<SVGCircleElement | null>(null);
  const basketLabel1Ref = useRef<HTMLSpanElement | null>(null);
  const draggingSwirlRef = useRef(false);
  const lastDragXRef = useRef<number | null>(null);

  useEffect(() => {
    engine.setMeterRefs({
      pourFillEl: pourFillRef.current,
      pourMarkerEl: pourMarkerRef.current,
      pourLabelEl: pourLabelRef.current,
      boilCircleEl: boilCircleRef.current,
      boilLabelEl: boilLabelRef.current,
      basketCircleEls: [basketCircle0Ref.current, basketCircle1Ref.current],
      basketLabelEls: [basketLabel0Ref.current, basketLabel1Ref.current],
    });
  }, [engine, save.upgrades.extraBasket, snap.buldak.step]);

  const unlockedSinkers = getUnlocked(SINKERS, effDay, isEndless);
  const unlockedTeas = getUnlocked(TEAS, effDay, isEndless);
  const unlockedSauces = getUnlocked(SAUCES, effDay, isEndless);
  const unlockedToppings = getUnlocked(TOPPINGS, effDay, isEndless);
  const unlockedSnacks = getUnlocked(SNACKS, effDay, isEndless);
  const hasTwoBaskets = save.upgrades.extraBasket > 0;

  const { boba, buldak, baskets } = snap;
  const sweetBottomPct = Math.round(boba.sweetSpotMin * 100);
  const sweetHeightPct = Math.round((boba.sweetSpotMax - boba.sweetSpotMin) * 100);

  return (
    <div className="flex-1 flex flex-col min-h-0 px-3 pt-2 pb-3 gap-2.5 max-w-[1440px] w-full mx-auto">
      {/* Serving Tray Strip */}
      <div className="cafe-card rounded-2xl px-3 py-2 flex items-center gap-3 min-h-[66px]">
        <div className="shrink-0 pr-2 border-r-2 border-[var(--cafe-border)]">
          <div className="font-display font-bold text-sm leading-tight">Serving Tray</div>
          <div className="text-[11px] font-bold text-[var(--cafe-ink-soft)] tabular-nums">
            {snap.tray.length}/5 ready
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto cafe-pill-scroll flex-1 py-0.5">
          {snap.tray.length === 0 ? (
            <span className="text-xs font-semibold text-[var(--cafe-ink-soft)] px-2">
              Finish a drink, Buldak bowl, or crispy snack below — it lands right here to serve!
            </span>
          ) : (
            snap.tray.map((item) => {
              const isWrong = snap.lastWrongTrayId === item.id;
              return (
                <div
                  key={item.id}
                  className={`relative flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-xl border-2 border-[var(--cafe-ink)] bg-[var(--cafe-card-elev)] shadow-xs shrink-0 transition-transform ${
                    isWrong ? 'animate-cafe-wobble' : 'hover:-translate-y-0.5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => engine.serveTrayItem(item.id)}
                    className="flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cafe-primary)] rounded-lg"
                    title="Click to serve matching customer"
                  >
                    <RecipeIcon recipe={item.recipe} size={34} />
                    <div className="leading-tight">
                      <div className="text-xs font-extrabold whitespace-nowrap">
                        {formatRecipeLabel(item.recipe)}
                      </div>
                      <div className="text-[10px] font-bold text-[var(--cafe-ink-soft)] flex items-center gap-1 whitespace-nowrap">
                        {item.recipe.kind === 'boba' ? (
                          <>
                            {item.recipe.ice && <Snowflake className="w-3 h-3 text-sky-500" />}
                            {item.madeByName ? `by ${item.madeByName}` : 'Click to serve'}
                          </>
                        ) : item.recipe.kind === 'buldak' ? (
                          <>
                            <Flame className="w-3 h-3 text-[#EC4C3B]" />
                            {item.madeByName ? `by ${item.madeByName}` : 'Click to serve'}
                          </>
                        ) : (
                          item.madeByName ? `by ${item.madeByName}` : 'Click to serve'
                        )}
                        {item.qualityBonus && <span className="text-[#4F9A66] font-extrabold">★</span>}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.discardTrayItem(item.id)}
                    className="ml-1 p-1 rounded-lg hover:bg-[#EC4C3B]/15 text-[var(--cafe-ink-soft)] hover:text-[#EC4C3B] cursor-pointer"
                    aria-label="Discard item"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3 Side-by-Side Kitchen Stations on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 flex-1 min-h-0">
        {/* ================= STATION 1: BOBA BAR ================= */}
        <section className="cafe-card rounded-2xl p-3 flex flex-col gap-2 min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base leading-none">Boba Bar</h2>
              <p className="text-[11px] font-bold text-[var(--cafe-ink-soft)] mt-0.5">
                Cup · Sinker · Hold tea · Swirl · Seal
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => engine.bobaToggleIce()}
                disabled={boba.step === 'empty' || boba.step === 'ready'}
                className={`cafe-chip px-2 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                  boba.ice && boba.step !== 'empty' ? 'cafe-chip-active' : ''
                }`}
              >
                <Snowflake className="w-3.5 h-3.5" />
                {boba.ice ? 'Ice On' : 'No Ice'}
              </button>
              <button
                type="button"
                onClick={() => engine.bobaDiscard()}
                disabled={boba.step === 'empty'}
                className="p-1.5 rounded-lg border-2 border-[var(--cafe-border)] hover:border-[#EC4C3B] hover:text-[#EC4C3B] text-[var(--cafe-ink-soft)] cursor-pointer disabled:opacity-40"
                title="Reset cup"
                aria-label="Discard cup"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex gap-2.5 flex-1 min-h-0">
            {/* Live Cup Preview + Vertical Sweet-Spot Pour Meter */}
            <div className="flex items-center gap-2 cafe-surface rounded-xl p-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (boba.step === 'empty') engine.bobaPlaceCup();
                  else if (boba.step === 'swirl') engine.bobaSwirl();
                  else if (boba.step === 'ready') engine.bobaSeal();
                }}
                className="flex flex-col items-center justify-center w-[76px] h-full rounded-lg hover:bg-black/5 cursor-pointer transition-transform active:scale-95"
                title={
                  boba.step === 'empty'
                    ? 'Click to place cup'
                    : boba.step === 'swirl'
                    ? 'Click/shake to swirl tiger stripes!'
                    : boba.step === 'ready'
                    ? 'Click to seal cup!'
                    : 'Boba cup preview'
                }
              >
                {boba.step === 'empty' ? (
                  <div className="text-center">
                    <div className="w-12 h-12 mx-auto rounded-xl border-2 border-dashed border-[var(--cafe-border)] flex items-center justify-center font-display font-bold text-lg text-[var(--cafe-ink-soft)]">
                      +
                    </div>
                    <span className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)] mt-1 block">
                      Place Cup
                    </span>
                  </div>
                ) : (
                  <>
                    <BobaCupSvg
                      tea={boba.tea}
                      sinker={boba.sinker}
                      ice={boba.ice}
                      swirlProgress={boba.swirlProgress}
                      sealed={boba.step === 'ready'}
                      fillLevel={boba.step === 'cup' ? 0.08 : Math.max(0.15, boba.pourLevel)}
                      size={58}
                    />
                    <span className="text-[10px] font-extrabold mt-0.5 leading-tight text-center">
                      {boba.step === 'swirl'
                        ? `Swirl ${Math.round(boba.swirlProgress * 100)}%`
                        : boba.step === 'ready'
                        ? 'Seal Now!'
                        : boba.sweetSpotHit
                        ? 'Sweet! ★'
                        : 'Cup Ready'}
                    </span>
                  </>
                )}
              </button>

              {/* Vertical Sweet-Spot Pour Meter (updated at 60 FPS via DOM refs) */}
              <div className="flex flex-col items-center gap-1 h-full justify-between">
                <div className="relative w-6 flex-1 min-h-[104px] rounded-full border-2 border-[var(--cafe-ink)] bg-[#EADFC7] dark:bg-[#2F202D] overflow-hidden">
                  {/* Green sweet-spot zone */}
                  <div
                    className="absolute left-0 right-0 border-y-2 border-[#3E7A4E] bg-[#75BC88]/45 z-10 pointer-events-none"
                    style={{
                      bottom: `${sweetBottomPct}%`,
                      height: `${sweetHeightPct}%`,
                    }}
                  />
                  {/* Live tea fill bar */}
                  <div
                    ref={pourFillRef}
                    className="absolute bottom-0 left-0 right-0 transition-none"
                    style={{ height: '0%', backgroundColor: '#D99B52' }}
                  />
                  {/* Crisp level line */}
                  <div
                    ref={pourMarkerRef}
                    className="absolute left-0 right-0 h-[3px] bg-[var(--cafe-ink)] z-20 pointer-events-none"
                    style={{ bottom: '0%' }}
                  />
                </div>
                <span
                  ref={pourLabelRef}
                  className="text-[10px] font-extrabold tabular-nums w-12 text-center whitespace-nowrap"
                >
                  Cup
                </span>
              </div>
            </div>

            {/* Sinkers + Hold-to-Pour Teas + Swirl/Seal */}
            <div className="flex-1 flex flex-col justify-between gap-1.5 min-w-0">
              <div>
                <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)] mb-1">
                  1. Sinker
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {SINKERS.map((s) => {
                    const unlocked = unlockedSinkers.some((u) => u.id === s.id);
                    const active = boba.sinker === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => engine.bobaSelectSinker(s.id)}
                        className={`cafe-chip px-2 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer truncate disabled:opacity-45 ${
                          active ? 'cafe-chip-active' : ''
                        }`}
                      >
                        {unlocked ? (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[var(--cafe-ink)] shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                        ) : (
                          <Lock className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">{unlocked ? s.short : `D${s.unlockDay}`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)] mb-1">
                  2. Hold to Pour Tea (release in green!)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {TEAS.map((t) => {
                    const unlocked = unlockedTeas.some((u) => u.id === t.id);
                    const active = boba.tea === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked || boba.step === 'swirl' || boba.step === 'ready'}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          engine.bobaStartPour(t.id);
                        }}
                        onPointerUp={() => engine.releaseTeaPour()}
                        onPointerCancel={() => engine.releaseTeaPour()}
                        className={`cafe-chip px-1.5 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer select-none touch-none disabled:opacity-45 ${
                          active ? 'cafe-chip-active' : ''
                        }`}
                      >
                        {unlocked ? (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[var(--cafe-ink)] shrink-0"
                            style={{ backgroundColor: t.color }}
                          />
                        ) : (
                          <Lock className="w-2.5 h-2.5 shrink-0" />
                        )}
                        <span className="truncate">{unlocked ? t.short : `D${t.unlockDay}`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={boba.step !== 'swirl'}
                  onClick={() => engine.bobaSwirl()}
                  className="cafe-btn flex-1 py-1.5 px-2 rounded-xl text-xs font-bold bg-[var(--cafe-chip)] cursor-pointer whitespace-nowrap"
                >
                  {boba.step === 'swirl'
                    ? `Swirl (${Math.round(boba.swirlProgress * 100)}%)`
                    : 'Swirl'}
                </button>
                <button
                  type="button"
                  disabled={boba.step !== 'ready' && boba.step !== 'swirl'}
                  onClick={() => engine.bobaSeal()}
                  className="cafe-btn cafe-btn-primary flex-1 py-1.5 px-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Seal Cup
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================= STATION 2: BULDAK POT ================= */}
        <section className="cafe-card rounded-2xl p-3 flex flex-col gap-2 min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base leading-none">Buldak Pot</h2>
              <p className="text-[11px] font-bold text-[var(--cafe-ink-soft)] mt-0.5">
                Boil green · Sauce · Drag swirl · Top · Plate
              </p>
            </div>
            <button
              type="button"
              onClick={() => engine.buldakDiscard()}
              disabled={buldak.step === 'empty'}
              className="p-1.5 rounded-lg border-2 border-[var(--cafe-border)] hover:border-[#EC4C3B] hover:text-[#EC4C3B] text-[var(--cafe-ink-soft)] cursor-pointer disabled:opacity-40"
              title="Clear pot/bowl"
              aria-label="Discard Buldak"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-2.5 flex-1 min-h-0">
            {/* Interactive Boiling Ring / Drag-to-Swirl Bowl */}
            <div className="cafe-surface rounded-xl p-2 flex flex-col items-center justify-center w-[104px] shrink-0 gap-1">
              {buldak.step === 'empty' || buldak.step === 'boiling' || buldak.step === 'burnt' ? (
                <button
                  type="button"
                  onClick={() => engine.buldakBoilOrDrain()}
                  className="relative flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform"
                  title={
                    buldak.step === 'empty'
                      ? 'Click to boil ramen'
                      : buldak.isAlDente
                      ? 'Click to drain into ceramic bowl!'
                      : 'Boiling ramen...'
                  }
                >
                  <svg width="72" height="72" viewBox="0 0 68 68">
                    <circle
                      cx="34"
                      cy="34"
                      r={RING_RADIUS}
                      fill="var(--cafe-card)"
                      stroke="var(--cafe-border)"
                      strokeWidth="6"
                    />
                    <circle
                      ref={boilCircleRef}
                      cx="34"
                      cy="34"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#F4C44E"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRC}
                      strokeDashoffset={RING_CIRC}
                      transform="rotate(-90 34 34)"
                    />
                    <circle cx="34" cy="34" r="14" fill="#F3CF86" stroke="var(--cafe-ink)" strokeWidth="2" />
                    <path
                      d="M25 34 Q30 29 34 34 Q38 39 43 34"
                      fill="none"
                      stroke="var(--cafe-ink)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span
                    ref={boilLabelRef}
                    className={`font-display font-bold text-xs mt-1 tabular-nums ${
                      buldak.isAlDente ? 'text-[#4B9B63]' : buldak.step === 'burnt' ? 'text-[#EC4C3B]' : ''
                    }`}
                  >
                    BOIL
                  </span>
                </button>
              ) : (
                <div
                  className="flex flex-col items-center justify-center w-full h-full cursor-grab active:cursor-grabbing rounded-lg hover:bg-black/5 select-none touch-none"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    draggingSwirlRef.current = true;
                    lastDragXRef.current = e.clientX;
                    if (buldak.step === 'sauced') engine.buldakSwirl(0.28);
                  }}
                  onPointerMove={(e) => {
                    if (!draggingSwirlRef.current || buldak.step !== 'sauced') return;
                    if (lastDragXRef.current !== null && Math.abs(e.clientX - lastDragXRef.current) > 10) {
                      lastDragXRef.current = e.clientX;
                      engine.buldakSwirl(0.18);
                    }
                  }}
                  onPointerUp={() => {
                    draggingSwirlRef.current = false;
                    lastDragXRef.current = null;
                  }}
                  onPointerLeave={() => {
                    draggingSwirlRef.current = false;
                    lastDragXRef.current = null;
                  }}
                  title="Drag across bowl (or click) to swirl sauce!"
                >
                  <BuldakBowlSvg
                    sauce={buldak.sauce}
                    topping={buldak.topping}
                    swirlProgress={buldak.swirlProgress}
                    size={66}
                  />
                  <span className="text-[10px] font-extrabold text-center leading-tight mt-0.5">
                    {buldak.step === 'drained'
                      ? 'Pick sauce'
                      : buldak.step === 'sauced'
                      ? `Swirl ${Math.round(buldak.swirlProgress * 100)}%`
                      : 'Top & Plate!'}
                  </span>
                </div>
              )}
            </div>

            {/* Sauces + Toppings + Plate */}
            <div className="flex-1 flex flex-col justify-between gap-1.5 min-w-0">
              <div>
                <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)] mb-1">
                  1. Squeeze Sauce
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {SAUCES.map((s) => {
                    const unlocked = unlockedSauces.some((u) => u.id === s.id);
                    const active = buldak.sauce === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!unlocked || (buldak.step !== 'drained' && buldak.step !== 'sauced' && buldak.step !== 'swirled')}
                        onClick={() => engine.buldakSelectSauce(s.id)}
                        className={`cafe-chip px-1.5 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 ${
                          active ? 'cafe-chip-active' : ''
                        }`}
                      >
                        {unlocked ? (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[var(--cafe-ink)] shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                        ) : (
                          <Lock className="w-2.5 h-2.5 shrink-0" />
                        )}
                        <span className="truncate">{unlocked ? s.short : `D${s.unlockDay}`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)] mb-1">
                  2. Topping
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {TOPPINGS.map((t) => {
                    const unlocked = unlockedToppings.some((u) => u.id === t.id);
                    const active = buldak.topping === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked || (buldak.step !== 'sauced' && buldak.step !== 'swirled')}
                        onClick={() => engine.buldakSelectTopping(t.id)}
                        className={`cafe-chip px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5 cursor-pointer truncate disabled:opacity-45 ${
                          active ? 'cafe-chip-active' : ''
                        }`}
                      >
                        {unlocked ? (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[var(--cafe-ink)] shrink-0"
                            style={{ backgroundColor: t.color }}
                          />
                        ) : (
                          <Lock className="w-2.5 h-2.5 shrink-0" />
                        )}
                        <span className="truncate">{unlocked ? t.short : `D${t.unlockDay}`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={buldak.step !== 'sauced'}
                  onClick={() => engine.buldakSwirl(0.35)}
                  className="cafe-btn flex-1 py-1.5 px-2 rounded-xl text-xs font-bold bg-[var(--cafe-chip)] cursor-pointer whitespace-nowrap"
                >
                  Swirl
                </button>
                <button
                  type="button"
                  disabled={buldak.step !== 'swirled'}
                  onClick={() => engine.buldakPlate()}
                  className="cafe-btn cafe-btn-primary flex-1 py-1.5 px-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Plate Bowl
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================= STATION 3: SNACK FRYER ================= */}
        <section className="cafe-card rounded-2xl p-3 flex flex-col gap-2 min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base leading-none">Snack Fryer</h2>
              <p className="text-[11px] font-bold text-[var(--cafe-ink-soft)] mt-0.5">
                Drop snack · Golden ring · Click to collect
              </p>
            </div>
            <span className="text-[11px] font-extrabold text-[var(--cafe-ink-soft)] whitespace-nowrap">
              {hasTwoBaskets ? '2 baskets' : '1 basket'}
            </span>
          </div>

          <div className="flex gap-2.5 flex-1 min-h-0">
            {/* Basket(s) with Golden Timer Rings */}
            <div className="flex gap-2 shrink-0">
              {[0, ...(hasTwoBaskets ? [1] : [])].map((idx) => {
                const b = baskets[idx];
                const circRef = idx === 0 ? basketCircle0Ref : basketCircle1Ref;
                const lblRef = idx === 0 ? basketLabel0Ref : basketLabel1Ref;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => engine.fryerCollect(idx)}
                    disabled={!b.snack}
                    className={`cafe-surface rounded-xl p-2 w-[92px] flex flex-col items-center justify-center gap-1 transition-transform ${
                      b.ready ? 'cursor-pointer ring-2 ring-[#75BC88] animate-happy-pulse' : b.burnt ? 'cursor-pointer' : 'cursor-default'
                    }`}
                    title={b.ready ? 'Click to collect golden snack!' : b.burnt ? 'Click to clear burnt basket' : 'Fryer basket'}
                  >
                    <div className="relative">
                      <svg width="66" height="66" viewBox="0 0 68 68">
                        <circle
                          cx="34"
                          cy="34"
                          r={RING_RADIUS}
                          fill="var(--cafe-card)"
                          stroke="var(--cafe-border)"
                          strokeWidth="6"
                        />
                        <circle
                          ref={circRef}
                          cx="34"
                          cy="34"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="#F4C44E"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={RING_CIRC}
                          strokeDashoffset={RING_CIRC}
                          transform="rotate(-90 34 34)"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        {b.snack ? (
                          <SnackSvg snack={b.snack} size={36} />
                        ) : (
                          <span className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)]">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      ref={lblRef}
                      className={`font-display font-bold text-[11px] tabular-nums ${
                        b.ready ? 'text-[#4B9B63]' : b.burnt ? 'text-[#EC4C3B]' : 'text-[var(--cafe-ink-soft)]'
                      }`}
                    >
                      {b.snack ? (b.ready ? 'COLLECT' : b.burnt ? 'CLEAR' : '0%') : 'OPEN'}
                    </span>
                    <span className="text-[9.5px] font-bold text-[var(--cafe-ink-soft)] truncate max-w-full">
                      {b.snack ? getSnack(b.snack).short : 'Ready'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Snack Dropper Cards */}
            <div className="flex-1 flex flex-col justify-between gap-1.5 min-w-0">
              <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)]">
                Drop Crispy Snack
              </div>
              <div className="flex flex-col gap-1 flex-1 justify-center">
                {SNACKS.map((sn) => {
                  const unlocked = unlockedSnacks.some((u) => u.id === sn.id);
                  return (
                    <button
                      key={sn.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => engine.fryerDropSnack(sn.id)}
                      className="cafe-chip px-2 py-1 rounded-xl flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45 hover:bg-[var(--cafe-primary)]/25"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {unlocked ? (
                          <SnackSvg snack={sn.id} size={24} />
                        ) : (
                          <Lock className="w-4 h-4 shrink-0 text-[var(--cafe-ink-soft)]" />
                        )}
                        <div className="text-left leading-tight truncate">
                          <div className="text-xs font-extrabold truncate">{sn.name}</div>
                          <div className="text-[10px] font-bold text-[var(--cafe-ink-soft)] tabular-nums">
                            {unlocked ? `${sn.cookSeconds.toFixed(1)}s · ${sn.price}c` : `Unlocks Day ${sn.unlockDay}`}
                          </div>
                        </div>
                      </div>
                      {unlocked && <Sparkles className="w-3.5 h-3.5 text-[var(--cafe-caramel)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
