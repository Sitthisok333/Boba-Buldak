import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Gift,
  Infinity as InfinityIcon,
  Lock,
  Moon,
  Music,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BACKDROPS,
  CAMPAIGN_DAYS,
  DIFFICULTIES,
  GACHA_COST,
  GACHA_DUP_REFUND,
  MILESTONES,
  OUTFITS,
  SAUCES,
  SINKERS,
  SNACKS,
  STICKERS,
  STICKER_SETS,
  TEAS,
  TOPPINGS,
  UPGRADES,
  getCompletedStickerSets,
} from '../game/catalog';
import type {
  BackdropId,
  DifficultyId,
  OutfitId,
  SaveData,
  ShiftSummary,
  UpgradeId,
} from '../game/types';
import { BobaCupSvg, BuldakBowlSvg, SnackSvg } from './FoodIcons';

function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-3xl',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#231922]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`cafe-card rounded-3xl w-full ${maxWidth} max-h-[88vh] flex flex-col overflow-hidden animate-cafe-pop`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[var(--cafe-border)] bg-[var(--cafe-card-elev)]">
          <div>
            <h2 className="font-display font-bold text-xl leading-tight">{title}</h2>
            {subtitle && (
              <p className="text-xs font-bold text-[var(--cafe-ink-soft)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border-2 border-[var(--cafe-border)] hover:border-[var(--cafe-ink)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto cafe-pill-scroll flex-1">{children}</div>
      </div>
    </div>
  );
}

export function DifficultyPicker({
  value,
  onChange,
  compact = false,
}: {
  value: DifficultyId;
  onChange: (d: DifficultyId) => void;
  compact?: boolean;
}) {
  const order: DifficultyId[] = ['cozy', 'normal', 'spicy'];
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${compact ? '' : 'justify-center'}`}>
      {order.map((id) => {
        const cfg = DIFFICULTIES[id];
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`cafe-chip px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap transition-transform ${
              active ? 'cafe-chip-active scale-[1.02]' : ''
            }`}
            title={cfg.tagline}
          >
            {cfg.label}
            {!compact && id === 'cozy' ? ' (Calm)' : ''}
          </button>
        );
      })}
    </div>
  );
}

/* =========================== DAY SELECT =========================== */
export function DaySelectModal({
  save,
  onClose,
  onChangeDifficulty,
  onStartDay,
  onStartEndless,
}: {
  save: SaveData;
  onClose: () => void;
  onChangeDifficulty: (d: DifficultyId) => void;
  onStartDay: (day: number) => void;
  onStartEndless: () => void;
}) {
  const diff = DIFFICULTIES[save.difficulty];
  return (
    <ModalFrame
      title="15-Day Cafe Campaign"
      subtitle="Finish every shift when the timer ends to earn up to 3 stars — no heart-loss game overs."
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-[var(--cafe-border)]">
        <div>
          <div className="text-xs font-extrabold text-[var(--cafe-ink-soft)] mb-1">
            Difficulty · {diff.tagline}
          </div>
          <DifficultyPicker value={save.difficulty} onChange={onChangeDifficulty} compact />
        </div>
        <button
          type="button"
          onClick={onStartEndless}
          className="cafe-btn cafe-btn-primary px-4 py-2.5 rounded-2xl font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <InfinityIcon className="w-4 h-4" />
          Endless Cozy Rush
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
        {CAMPAIGN_DAYS.map((d) => {
          const unlocked = d.day <= save.highestUnlockedDay;
          const stars = save.dayStars[d.day] ?? 0;
          return (
            <button
              key={d.day}
              type="button"
              disabled={!unlocked}
              onClick={() => onStartDay(d.day)}
              className={`cafe-surface rounded-2xl p-3 text-left transition-transform flex flex-col justify-between gap-2 ${
                unlocked
                  ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[var(--cafe-ink)]'
                  : 'opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-base leading-tight">
                    Day {d.day}
                  </div>
                  <div className="text-xs font-bold text-[var(--cafe-ink-soft)]">{d.title}</div>
                </div>
                {unlocked ? (
                  <div className="flex items-center gap-0.5 shrink-0">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= stars
                            ? 'fill-[#F4C44E] text-[#4B342B]'
                            : 'text-[var(--cafe-border)]'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <Lock className="w-4 h-4 text-[var(--cafe-ink-soft)] shrink-0" />
                )}
              </div>

              <div className="text-[11px] font-bold text-[var(--cafe-ink-soft)] tabular-nums">
                {d.durationSec}s shift · {Math.round(d.basePatienceSec * diff.patienceMult)}s calm · 3★ {d.starGoals[2]}
              </div>

              {d.unlocks.length > 0 && (
                <div className="text-[10.5px] font-extrabold text-[#4B8F5E] dark:text-[#7DD39D] leading-snug">
                  Unlocks: {d.unlocks.join(' · ')}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </ModalFrame>
  );
}

/* =========================== SHOP (UPGRADES + DECOR & MOCHI) =========================== */
export function ShopModal({
  save,
  onClose,
  onBuyUpgrade,
  onSelectBackdrop,
  onSelectOutfit,
}: {
  save: SaveData;
  onClose: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectBackdrop: (id: BackdropId) => void;
  onSelectOutfit: (id: OutfitId) => void;
}) {
  const [tab, setTab] = useState<'upgrades' | 'decor'>('upgrades');

  return (
    <ModalFrame
      title="Cafe Shop & Decor"
      subtitle="Upgrade kitchen gear or dress up Mochi VIP & Madam Caitlin's cafe!"
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--cafe-chip)] border-2 border-[var(--cafe-border)]">
          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer ${
              tab === 'upgrades' ? 'bg-[var(--cafe-primary)] text-[var(--cafe-btn-text)]' : ''
            }`}
          >
            Station Upgrades (6)
          </button>
          <button
            type="button"
            onClick={() => setTab('decor')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer ${
              tab === 'decor' ? 'bg-[var(--cafe-primary)] text-[var(--cafe-btn-text)]' : ''
            }`}
          >
            Decor &amp; Mochi
          </button>
        </div>

        <div className="flex items-center gap-1.5 font-display font-bold text-base tabular-nums">
          <Coins className="w-4 h-4 text-[#D99B52]" />
          {save.coins} coins
        </div>
      </div>

      {tab === 'upgrades' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {UPGRADES.map((u) => {
            const lv = save.upgrades[u.id] ?? 0;
            const maxed = lv >= u.maxLevel;
            const cost = maxed ? 0 : u.costs[lv];
            const canAfford = !maxed && save.coins >= cost;
            return (
              <div key={u.id} className="cafe-surface rounded-2xl p-3.5 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-base">{u.name}</h3>
                    <span className="text-xs font-extrabold text-[var(--cafe-ink-soft)] tabular-nums">
                      Lv {lv}/{u.maxLevel}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[var(--cafe-ink-soft)] mt-0.5 leading-snug">
                    {u.description}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#4B8F5E] dark:text-[#7DD39D]">
                    {u.effectLabel(lv)}
                  </span>
                  <button
                    type="button"
                    disabled={maxed || !canAfford}
                    onClick={() => onBuyUpgrade(u.id)}
                    className="cafe-btn cafe-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer"
                  >
                    {maxed ? 'Maxed' : `${cost} coins`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-display font-bold text-base mb-2">Cafe Backdrops</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BACKDROPS.map((b) => {
                const owned = save.ownedBackdrops.includes(b.id);
                const equipped = save.equippedBackdrop === b.id;
                const canAfford = owned || save.coins >= b.cost;
                return (
                  <div key={b.id} className="cafe-surface rounded-2xl p-3 flex flex-col gap-2">
                    <div
                      className="h-12 rounded-xl border-2 border-[var(--cafe-ink)]"
                      style={{ backgroundColor: b.swatch }}
                    />
                    <div className="font-display font-bold text-sm leading-tight">{b.name}</div>
                    <div className="text-[11px] font-semibold text-[var(--cafe-ink-soft)] leading-snug flex-1">
                      {b.description}
                    </div>
                    <button
                      type="button"
                      disabled={equipped || !canAfford}
                      onClick={() => onSelectBackdrop(b.id)}
                      className={`cafe-btn px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        equipped ? 'bg-[var(--cafe-mint)] text-[#231922]' : 'cafe-btn-primary'
                      }`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Use' : `${b.cost} coins`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-base mb-2">Mochi VIP Outfits</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {OUTFITS.map((o) => {
                const owned = save.ownedOutfits.includes(o.id);
                const equipped = save.equippedOutfit === o.id;
                const canAfford = owned || save.coins >= o.cost;
                return (
                  <div key={o.id} className="cafe-surface rounded-2xl p-3 flex flex-col gap-2">
                    <div
                      className="h-12 rounded-xl border-2 border-[var(--cafe-ink)] flex items-center justify-center font-display text-xl"
                      style={{ backgroundColor: o.swatch, color: '#4B342B' }}
                    >
                      {o.id === 'chef' ? '👨‍🍳' : o.id === 'strawberry' ? '🍓' : '☀️'}
                    </div>
                    <div className="font-display font-bold text-sm leading-tight">{o.name}</div>
                    <div className="text-[11px] font-semibold text-[var(--cafe-ink-soft)] leading-snug flex-1">
                      {o.description}
                    </div>
                    <button
                      type="button"
                      disabled={equipped || !canAfford}
                      onClick={() => onSelectOutfit(o.id)}
                      className={`cafe-btn px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        equipped ? 'bg-[var(--cafe-mint)] text-[#231922]' : 'cafe-btn-primary'
                      }`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Wear' : `${o.cost} coins`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}

/* =========================== GACHA & 12-STICKER ALBUM =========================== */
export interface GachaResult {
  stickerId: string;
  isDuplicate: boolean;
  refund: number;
}

export function GachaModal({
  save,
  onClose,
  onPullGacha,
}: {
  save: SaveData;
  onClose: () => void;
  onPullGacha: () => GachaResult | null;
}) {
  const [cranking, setCranking] = useState(false);
  const [lastResult, setLastResult] = useState<GachaResult | null>(null);
  const completedSets = getCompletedStickerSets(save.stickers);
  const unlockedCount = STICKERS.filter((s) => (save.stickers[s.id] ?? 0) > 0).length;

  const handleCrank = () => {
    if (cranking || save.coins < GACHA_COST) return;
    setCranking(true);
    setLastResult(null);
    window.setTimeout(() => {
      const res = onPullGacha();
      setLastResult(res);
      setCranking(false);
    }, 640);
  };

  const revealedSticker = lastResult ? STICKERS.find((s) => s.id === lastResult.stickerId) : null;

  return (
    <ModalFrame
      title="Cozy Gacha & Sticker Album"
      subtitle={`Collect all 12 stickers (${unlockedCount}/12) · Each completed set grants permanent +8% tips!`}
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      {/* Capsule Machine Hero */}
      <div className="cafe-surface rounded-2xl p-4 mb-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-20 h-20 rounded-full border-[3px] border-[var(--cafe-ink)] bg-[var(--cafe-card)] flex items-center justify-center text-4xl shadow-sm ${
              cranking ? 'animate-gacha-shake' : ''
            }`}
          >
            {cranking ? '🎁' : revealedSticker ? revealedSticker.symbol : '🔮'}
          </div>
          <div>
            <div className="font-display font-bold text-lg">Capsule Machine</div>
            <div className="text-xs font-bold text-[var(--cafe-ink-soft)]">
              {GACHA_COST} coins per crank · Duplicates refund +{GACHA_DUP_REFUND} coins
            </div>
            {revealedSticker && (
              <div className="mt-1.5 text-sm font-extrabold text-[#4B8F5E] dark:text-[#7DD39D] animate-capsule-drop">
                {lastResult?.isDuplicate
                  ? `Duplicate ${revealedSticker.name}! (+${lastResult.refund}c refund)`
                  : `NEW! ${revealedSticker.name} added to album!`}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-end gap-1.5 shrink-0">
          <div className="text-xs font-extrabold tabular-nums flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-[#D99B52]" /> {save.coins} coins
          </div>
          <button
            type="button"
            disabled={cranking || save.coins < GACHA_COST}
            onClick={handleCrank}
            className="cafe-btn cafe-btn-primary px-5 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            {cranking ? 'Cranking…' : `Crank (${GACHA_COST}c)`}
          </button>
        </div>
      </div>

      {/* 3 Sets of 4 Stickers */}
      <div className="flex flex-col gap-4">
        {STICKER_SETS.map((set) => {
          const members = STICKERS.filter((s) => s.setId === set.id);
          const done = completedSets.includes(set.id);
          return (
            <div key={set.id}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display font-bold text-base flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-[var(--cafe-ink)]"
                    style={{ backgroundColor: set.color }}
                  />
                  {set.name}
                </h3>
                <span className="text-xs font-extrabold text-[var(--cafe-ink-soft)]">
                  {done ? `Complete · ${set.bonusLabel} active!` : `Complete set: ${set.bonusLabel}`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {members.map((st) => {
                  const count = save.stickers[st.id] ?? 0;
                  const owned = count > 0;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-2xl border-2 p-2.5 text-center transition-transform ${
                        owned
                          ? 'border-[var(--cafe-ink)] bg-[var(--cafe-card-elev)]'
                          : 'border-dashed border-[var(--cafe-border)] bg-[var(--cafe-chip)]/55 opacity-65'
                      }`}
                    >
                      <div className="text-3xl mb-1">{owned ? st.symbol : '❔'}</div>
                      <div className="text-xs font-extrabold leading-tight">
                        {owned ? st.name : 'Locked'}
                      </div>
                      <div className="text-[10px] font-bold text-[var(--cafe-ink-soft)] mt-0.5 tabular-nums">
                        {owned ? `${st.rarity} · ×${count}` : st.rarity}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

/* =========================== RECIPE BOOK =========================== */
export function RecipesModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame
      title="Cafe Recipe Book"
      subtitle="Everything unlocks naturally as you play through Days 1–10 (all unlocked in Endless!)."
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      {/* Dedication Banner */}
      <div
        className="rounded-2xl border-[2.5px] border-[var(--cafe-ink)] px-4 py-3 text-center mb-5 font-display font-bold text-base shadow-sm"
        style={{ backgroundColor: 'var(--cafe-primary)', color: 'var(--cafe-btn-text)' }}
      >
        Handcrafted specially for Madam Caitlin 💛
      </div>

      <div className="flex flex-col gap-5 text-sm">
        <div className="cafe-surface rounded-2xl p-3.5">
          <div className="flex items-center gap-2 font-display font-bold text-base mb-1">
            <Sparkles className="w-4 h-4 text-[#EC4C3B]" /> Fire &amp; Ice Combo (+50% Tips!)
          </div>
          <p className="text-xs font-bold text-[var(--cafe-ink-soft)]">
            Serve a hot Buldak bowl AND a cold Milktea to the same customer within 15 seconds for a sparkly
            <strong> +50% tip bonus</strong> (doubled to 2× bonus during <strong>Happy Hour</strong> on Day 3+ and Endless!).
          </p>
        </div>

        <div>
          <h3 className="font-display font-bold text-base mb-2">Boba Bar — Teas &amp; Sinkers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TEAS.map((t) => (
              <div key={t.id} className="cafe-surface rounded-xl p-2 flex items-center gap-2.5">
                <BobaCupSvg tea={t.id} sinker="tapioca" ice size={36} />
                <div>
                  <div className="font-extrabold text-xs">{t.name}</div>
                  <div className="text-[11px] font-bold text-[var(--cafe-ink-soft)]">
                    Unlocks Day {t.unlockDay} · {t.price}c base
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
            {SINKERS.map((s) => (
              <div key={s.id} className="cafe-surface rounded-xl p-2 text-center">
                <span
                  className="inline-block w-4 h-4 rounded-full border border-[var(--cafe-ink)] mb-1"
                  style={{ backgroundColor: s.color }}
                />
                <div className="text-[11px] font-extrabold">{s.name}</div>
                <div className="text-[10px] font-bold text-[var(--cafe-ink-soft)]">Day {s.unlockDay}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-display font-bold text-base mb-2">Buldak Pot — Sauces &amp; Toppings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SAUCES.map((s) => (
              <div key={s.id} className="cafe-surface rounded-xl p-2 flex items-center gap-2">
                <BuldakBowlSvg sauce={s.id} topping="egg" size={38} />
                <div>
                  <div className="font-extrabold text-xs">{s.name}</div>
                  <div className="text-[10.5px] font-bold text-[var(--cafe-ink-soft)]">
                    Day {s.unlockDay} · {s.price}c
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
            {TOPPINGS.map((t) => (
              <div key={t.id} className="cafe-surface rounded-xl p-2 text-center text-[11px] font-extrabold">
                {t.name} <span className="text-[var(--cafe-ink-soft)]">· D{t.unlockDay}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-display font-bold text-base mb-2">Snack Fryer</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SNACKS.map((sn) => (
              <div key={sn.id} className="cafe-surface rounded-xl p-2 flex items-center gap-2">
                <SnackSvg snack={sn.id} size={36} />
                <div>
                  <div className="font-extrabold text-xs">{sn.name}</div>
                  <div className="text-[10.5px] font-bold text-[var(--cafe-ink-soft)]">
                    Day {sn.unlockDay} · {sn.cookSeconds.toFixed(1)}s · {sn.price}c
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}

/* =========================== 10 LIFETIME MILESTONES =========================== */
export function MilestonesModal({
  save,
  onClose,
}: {
  save: SaveData;
  onClose: () => void;
}) {
  const claimed = save.milestonesClaimed.length;
  return (
    <ModalFrame
      title="Lifetime Cafe Milestones"
      subtitle={`${claimed}/${MILESTONES.length} earned — rewards deposit automatically when unlocked!`}
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {MILESTONES.map((ms) => {
          const done = save.milestonesClaimed.includes(ms.id);
          const current = Math.min(ms.target, save.stats[ms.statKey]);
          const pct = Math.round((current / ms.target) * 100);
          return (
            <div
              key={ms.id}
              className={`cafe-surface rounded-2xl p-3 flex flex-col gap-1.5 ${
                done ? 'border-[var(--cafe-mint)]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {done ? (
                    <span className="w-6 h-6 rounded-full bg-[var(--cafe-mint)] text-[#231922] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <Award className="w-5 h-5 text-[var(--cafe-caramel)] shrink-0" />
                  )}
                  <div>
                    <div className="font-display font-bold text-sm leading-tight">{ms.title}</div>
                    <div className="text-[11px] font-semibold text-[var(--cafe-ink-soft)]">
                      {ms.description}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#D99B52] shrink-0 tabular-nums">
                  +{ms.reward}c
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--cafe-chip)] overflow-hidden mt-1">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: done ? 'var(--cafe-mint)' : 'var(--cafe-primary)',
                  }}
                />
              </div>
              <div className="text-[10.5px] font-bold text-[var(--cafe-ink-soft)] text-right tabular-nums">
                {done ? 'Claimed!' : `${current}/${ms.target}`}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

/* =========================== PAUSE MODAL =========================== */
export function PauseModal({
  save,
  isEndless,
  isCoop = false,
  onResume,
  onRestart,
  onFinishSaveEndless,
  onQuitToTitle,
  onToggleMusic,
  onToggleSfx,
  onToggleNight,
}: {
  save: SaveData;
  isEndless: boolean;
  isCoop?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onFinishSaveEndless: () => void;
  onQuitToTitle: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleNight: () => void;
}) {
  return (
    <ModalFrame
      title="Cafe Paused"
      subtitle="Everything is safely waiting — press Esc or P to jump back in."
      onClose={onResume}
      maxWidth="max-w-md"
    >
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="cafe-btn cafe-btn-primary w-full py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" /> Resume Shift
        </button>

        {isEndless && (
          <button
            type="button"
            onClick={onFinishSaveEndless}
            className="cafe-btn w-full py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--cafe-mint)', color: '#231922' }}
          >
            <Save className="w-4 h-4" /> Finish &amp; Save Shift
          </button>
        )}

        <div className="grid grid-cols-3 gap-2 my-1">
          <button
            type="button"
            onClick={onToggleMusic}
            className="cafe-chip py-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 cursor-pointer"
          >
            <Music className="w-4 h-4" />
            {save.musicMuted ? 'Music Off' : 'Music On'}
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            className="cafe-chip py-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 cursor-pointer"
          >
            {save.sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {save.sfxMuted ? 'SFX Off' : 'SFX On'}
          </button>
          <button
            type="button"
            onClick={onToggleNight}
            className="cafe-chip py-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 cursor-pointer"
          >
            {save.nightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {save.nightMode ? 'Daylight' : 'Night'}
          </button>
        </div>

        {!isCoop && (
          <button
            type="button"
            onClick={onRestart}
            className="cafe-btn w-full py-2 rounded-2xl text-sm font-bold bg-[var(--cafe-chip)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Restart Shift
          </button>
        )}

        <button
          type="button"
          onClick={onQuitToTitle}
          className="cafe-chip w-full py-2 rounded-2xl text-xs font-extrabold cursor-pointer mt-1"
        >
          Quit to Title Screen
        </button>
      </div>
    </ModalFrame>
  );
}

/* =========================== END-OF-SHIFT SUMMARY =========================== */
export function SummaryModal({
  summary,
  onNextDay,
  onReplay,
  onOpenShop,
  onTitle,
}: {
  summary: ShiftSummary;
  onNextDay: () => void;
  onReplay: () => void;
  onOpenShop: () => void;
  onTitle: () => void;
}) {
  const isEndless = summary.mode === 'endless';
  return (
    <ModalFrame
      title={isEndless ? 'Endless Shift Saved!' : `Day ${summary.day} Complete!`}
      subtitle={
        isEndless
          ? `${DIFFICULTIES[summary.difficulty].label} mode · Coins, streak, and high score banked offline.`
          : summary.newlyUnlockedDay
          ? `Awesome shift! Day ${summary.newlyUnlockedDay} is now unlocked!`
          : 'Great hospitality at Madam Caitlin’s cafe!'
      }
      onClose={onTitle}
      maxWidth="max-w-lg"
    >
      {!isEndless && (
        <div className="flex items-center justify-center gap-3 mb-4">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-10 h-10 ${
                s <= summary.starsEarned
                  ? 'fill-[#F4C44E] text-[#4B342B]'
                  : 'text-[var(--cafe-border)]'
              }`}
            />
          ))}
        </div>
      )}

      {isEndless && summary.isNewHighScore && (
        <div className="flex items-center justify-center gap-1.5 text-sm font-display font-bold text-[#D99B52] mb-3">
          <Trophy className="w-4 h-4" /> New Endless High Score!
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
        <StatTile label="Coins Earned" value={`+${summary.coinsEarned}`} />
        <StatTile label="Score" value={`${summary.score}`} />
        <StatTile label="Served" value={`${summary.servedCustomers}`} />
        <StatTile label="Fire & Ice" value={`${summary.fireIceCount}`} />
        <StatTile label="Best Streak" value={`${summary.bestStreak}`} />
        <StatTile label="Mochi VIP" value={`${summary.mochiServed}`} />
      </div>

      <div className="flex flex-wrap gap-2">
        {!isEndless && summary.day < 15 && (
          <button
            type="button"
            onClick={onNextDay}
            className="cafe-btn cafe-btn-primary flex-1 py-2.5 px-4 rounded-2xl text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Play Day {summary.day + 1}
          </button>
        )}
        <button
          type="button"
          onClick={onReplay}
          className="cafe-btn flex-1 py-2.5 px-4 rounded-2xl text-sm font-bold bg-[var(--cafe-chip)] cursor-pointer whitespace-nowrap"
        >
          {isEndless ? 'Play Endless Again' : 'Replay Day'}
        </button>
        <button
          type="button"
          onClick={onOpenShop}
          className="cafe-btn py-2.5 px-4 rounded-2xl text-sm font-bold bg-[var(--cafe-card-elev)] cursor-pointer whitespace-nowrap"
        >
          Shop &amp; Decor
        </button>
      </div>
    </ModalFrame>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="cafe-surface rounded-xl p-2.5 text-center">
      <div className="font-display font-bold text-lg tabular-nums leading-tight">{value}</div>
      <div className="text-[11px] font-bold text-[var(--cafe-ink-soft)]">{label}</div>
    </div>
  );
}
