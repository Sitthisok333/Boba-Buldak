import type { CafeAudioEngine } from './audio';
import {
  DIFFICULTIES,
  MILESTONES,
  MOCHI_NOTES,
  MOCHI_PROFILE,
  REGULAR_CHARACTERS,
  SAUCES,
  SINKERS,
  SNACKS,
  TEAS,
  TOPPINGS,
  YELLOW_SHADES,
  getDayDef,
  getSauce,
  getSinker,
  getSnack,
  getTea,
  getTopping,
  getTotalTipMultiplier,
  getUnlocked,
} from './catalog';
import {
  type CustomerHitBox,
  type FloatingPopup,
  type Particle,
  renderCafeScene,
} from './canvasRenderer';
import type { CoopLastEvent, CoopRole, CoopRoomDoc } from './coopTypes';
import type {
  BobaStationState,
  BuldakStationState,
  Customer,
  DifficultyId,
  EngineSnapshot,
  FryerBasketState,
  GameMode,
  MilestoneId,
  MilestoneToast,
  OrderRecipe,
  OrderSlot,
  SaveData,
  ShiftSummary,
  SinkerId,
  SauceId,
  SnackId,
  TeaId,
  ToppingId,
  TrayItem,
} from './types';

export interface CoopEngineHooks {
  role: CoopRole;
  roomCode: string;
  myName: string;
  difficulty: DifficultyId;
  onHostSync: (patch: {
    shiftTimeLeft: number;
    happyHourActive: boolean;
    customers: Customer[];
    missedCustomers: number;
    streakReset?: boolean;
    lastEvent?: CoopLastEvent;
  }) => void;
  onTrayAdd: (item: TrayItem) => void;
  onTrayDiscard: (trayId: string) => void;
  onServeAttempt: (customerId: string, item: TrayItem) => void;
  onShiftFinish: () => void;
}

export interface MeterRefs {
  pourFillEl: HTMLDivElement | null;
  pourMarkerEl: HTMLDivElement | null;
  pourLabelEl: HTMLSpanElement | null;
  boilCircleEl: SVGCircleElement | null;
  boilLabelEl: HTMLSpanElement | null;
  basketCircleEls: Array<SVGCircleElement | null>;
  basketLabelEls: Array<HTMLSpanElement | null>;
}

const FIXED_DT = 1 / 60;
const MAX_PARTICLES = 120;
const MAX_POPUPS = 32;
const MAX_TRAY = 5;
const FIRE_ICE_WINDOW_SEC = 15;
const HAPPY_HOUR_DURATION_SEC = 15;

const RING_CIRC = 2 * Math.PI * 26;

export class BobaBuldakEngine {
  private audio: CafeAudioEngine;
  private getSave: () => SaveData;
  private updateSave: (updater: (prev: SaveData) => SaveData) => SaveData;
  private onSnapshot: (snap: EngineSnapshot) => void;
  private onShiftEnd: (summary: ShiftSummary) => void;
  private onMilestoneToast: (toast: MilestoneToast) => void;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private canvasW = 900;
  private canvasH = 260;
  private hitBoxes: CustomerHitBox[] = [];
  private hoveredCustomerId: string | null = null;

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private accumulator = 0;
  private elapsedRealTime = 0;
  private hudEmitTimer = 0;
  private petalTimer = 0;
  private idCounter = 1;

  private meterRefs: MeterRefs = {
    pourFillEl: null,
    pourMarkerEl: null,
    pourLabelEl: null,
    boilCircleEl: null,
    boilLabelEl: null,
    basketCircleEls: [null, null],
    basketLabelEls: [null, null],
  };

  // Simulation state (lives completely outside React!)
  private isPlaying = false;
  private isPaused = false;
  private mode: GameMode = 'campaign';
  private day = 1;
  private shiftDuration = 90;
  private shiftTimeLeft = 90;
  private shiftElapsed = 0;
  private spawnTimer = 1.0;
  private nextCustomerCount = 0;
  private genderBalance = 0;

  private happyHourTriggered = false;
  private happyHourActive = false;
  private happyHourLeft = 0;
  private nextEndlessHappyHour = 48;

  private coinsEarned = 0;
  private tipsEarned = 0;
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private servedCustomers = 0;
  private missedCustomers = 0;
  private fireIceCount = 0;
  private sweetSpots = 0;
  private mochiServed = 0;
  private newMilestonesThisShift: MilestoneId[] = [];

  private bannerText: string | null = null;
  private bannerSub: string | null = null;
  private bannerTimer = 0;

  private customers: Customer[] = [];
  private tray: TrayItem[] = [];
  private lastWrongTrayId: string | null = null;
  private wrongTimer = 0;

  private coopHooks: CoopEngineHooks | null = null;
  private coopSyncTimer = 0;
  private lastRemoteEventId: string | null = null;

  private boba: BobaStationState;
  private buldak: BuldakStationState;
  private baskets: FryerBasketState[];

  private particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    life: 0,
    maxLife: 1,
    color: '#F4C44E',
    shape: 'circle',
    rotation: 0,
    vRot: 0,
  }));

  private popups: FloatingPopup[] = Array.from({ length: MAX_POPUPS }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -28,
    text: '',
    color: '#4B342B',
    life: 0,
    maxLife: 1,
    scale: 1,
  }));

  constructor(opts: {
    audio: CafeAudioEngine;
    getSave: () => SaveData;
    updateSave: (updater: (prev: SaveData) => SaveData) => SaveData;
    onSnapshot: (snap: EngineSnapshot) => void;
    onShiftEnd: (summary: ShiftSummary) => void;
    onMilestoneToast: (toast: MilestoneToast) => void;
  }) {
    this.audio = opts.audio;
    this.getSave = opts.getSave;
    this.updateSave = opts.updateSave;
    this.onSnapshot = opts.onSnapshot;
    this.onShiftEnd = opts.onShiftEnd;
    this.onMilestoneToast = opts.onMilestoneToast;

    this.boba = this.createEmptyBoba();
    this.buldak = this.createEmptyBuldak();
    this.baskets = [this.createEmptyBasket(0), this.createEmptyBasket(1)];
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.idCounter++}`;
  }

  private createEmptyBoba(): BobaStationState {
    const teaLv = this.getSave().upgrades.teaSpeed;
    // Gentle wide sweet-spot band, widens slightly with Tea Brewer Speed
    const halfBand = 0.085 + teaLv * 0.012;
    const center = 0.72;
    return {
      step: 'empty',
      sinker: null,
      ice: true,
      tea: null,
      pourLevel: 0,
      pourHolding: false,
      sweetSpotMin: Number((center - halfBand).toFixed(3)),
      sweetSpotMax: Number((center + halfBand).toFixed(3)),
      sweetSpotHit: false,
      swirlProgress: 0,
      swirlClicks: 0,
    };
  }

  private createEmptyBuldak(): BuldakStationState {
    return {
      step: 'empty',
      boilProgress: 0,
      alDenteMin: 0.78,
      alDenteMax: 1.0,
      isAlDente: false,
      hitAlDente: false,
      burnTimer: 0,
      sauce: null,
      swirlProgress: 0,
      topping: 'none',
    };
  }

  private createEmptyBasket(id: number): FryerBasketState {
    return {
      id,
      snack: null,
      progress: 0,
      ready: false,
      burnt: false,
      burnTimer: 0,
    };
  }

  public setMeterRefs(refs: Partial<MeterRefs>): void {
    this.meterRefs = { ...this.meterRefs, ...refs };
    this.syncMeterDOM();
  }

  public attachCanvas(canvas: HTMLCanvasElement | null): void {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    if (canvas) {
      this.resizeCanvas();
      this.renderCanvasFrame();
    }
  }

  public resizeCanvas(): void {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.canvasW = w;
    this.canvasH = h;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      const clampedDt = Math.min(0.05, Math.max(0, rawDt));
      this.elapsedRealTime += clampedDt;

      if (this.isPlaying && !this.isPaused) {
        this.accumulator += clampedDt;
        while (this.accumulator >= FIXED_DT) {
          this.fixedUpdate(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }
      } else {
        // Still gently drift ambient sakura petals even while paused
        this.updateParticles(clampedDt * 0.45);
      }

      this.syncMeterDOM();
      this.renderCanvasFrame();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopPour();
  }

  public attachCoopHooks(hooks: CoopEngineHooks | null): void {
    this.coopHooks = hooks;
    this.coopSyncTimer = 0;
    this.lastRemoteEventId = null;
  }

  public getCustomersCopy(): Customer[] {
    return this.customers.map((c) => ({ ...c, orders: c.orders.map((o) => ({ ...o })) }));
  }

  public getShiftDuration(): number {
    return this.shiftDuration;
  }

  private getEffectiveDifficulty(): DifficultyId {
    return this.coopHooks?.difficulty ?? this.getSave().difficulty;
  }

  public applyRemoteRoomState(room: CoopRoomDoc): void {
    if (!this.isPlaying || !this.coopHooks) return;
    const isGuest = this.coopHooks.role === 'guest';

    // Keep room difficulty synced in hooks
    this.coopHooks.difficulty = room.difficulty;

    // Always sync shared scoreboard & shared tray for BOTH host and guest!
    this.tray = (room.tray ?? []).map((t) => ({ ...t }));
    this.coinsEarned = room.coinsEarned ?? 0;
    this.tipsEarned = room.tipsEarned ?? 0;
    this.score = room.score ?? 0;
    this.streak = room.streak ?? 0;
    this.bestStreak = Math.max(this.bestStreak, room.bestStreak ?? 0);
    this.servedCustomers = room.servedCustomers ?? 0;
    this.missedCustomers = room.missedCustomers ?? 0;
    this.fireIceCount = room.fireIceCount ?? 0;
    this.mochiServed = room.mochiServed ?? 0;

    if (isGuest) {
      this.shiftTimeLeft = room.shiftTimeLeft ?? this.shiftTimeLeft;
      this.happyHourActive = Boolean(room.happyHourActive);
    }

    // Reconcile customers smoothly while keeping local blink/entering animation alive
    const remoteCustomers = room.customers ?? [];
    if (isGuest) {
      const localMap = new Map(this.customers.map((c) => [c.id, c]));
      this.customers = remoteCustomers.map((rc) => {
        const local = localMap.get(rc.id);
        return {
          ...rc,
          entering: local ? local.entering : 0.25,
          blinkTimer: local ? local.blinkTimer : 2.0,
          isBlinking: local ? local.isBlinking : false,
          leaveTimer:
            local && local.leaving === rc.leaving && rc.leaving !== 'none'
              ? local.leaveTimer
              : rc.leaveTimer ?? 0,
        };
      });
    } else {
      // Host keeps newly spawned local customers while absorbing Guest serves unconditionally
      const remoteMap = new Map(remoteCustomers.map((rc) => [rc.id, rc]));
      this.customers = this.customers.map((lc) => {
        const rc = remoteMap.get(lc.id);
        if (!rc) return lc;
        const mergedOrders = lc.orders.map((lo) => {
          const ro = rc.orders.find((o) => o.id === lo.id);
          return ro && ro.served ? ro : lo;
        });
        const newlyHappy = rc.leaving === 'happy' && lc.leaving !== 'happy';
        const newlyServed =
          mergedOrders.filter((o) => o.served).length > lc.orders.filter((o) => o.served).length;
        return {
          ...lc,
          orders: mergedOrders,
          leaving: rc.leaving === 'happy' ? 'happy' : lc.leaving,
          leaveTimer: newlyHappy ? (rc.leaveTimer ?? 0) : lc.leaveTimer,
          patience: newlyServed ? Math.max(lc.patience, rc.patience) : lc.patience,
          noteText: rc.noteText ?? lc.noteText,
          noteTimer: rc.noteTimer > lc.noteTimer ? rc.noteTimer : lc.noteTimer,
          spicyTimer: Math.max(lc.spicyTimer, rc.spicyTimer),
          happyTimer: Math.max(lc.happyTimer, rc.happyTimer),
          fireIceAwarded: lc.fireIceAwarded || rc.fireIceAwarded,
          lastServedKind: rc.lastServedKind ?? lc.lastServedKind,
          lastServedAt: rc.lastServedAt ?? lc.lastServedAt,
        };
      });
    }

    // Trigger remote audio & celebratory popups exactly once per event ID
    const ev = room.lastEvent;
    if (ev && ev.id && ev.id !== this.lastRemoteEventId) {
      this.lastRemoteEventId = ev.id;
      const x =
        typeof ev.slotIndex === 'number'
          ? (() => {
              const marginX = Math.max(85, this.canvasW * 0.12);
              const usableW = Math.max(240, this.canvasW - marginX * 2);
              return marginX + ev.slotIndex * (usableW / 3);
            })()
          : this.canvasW / 2;

      if (ev.kind === 'fire_ice') {
        this.audio.fireIceChord();
        this.burstCelebration(x, 128, '#5DA9E9', 16);
        this.burstCelebration(x, 128, '#EC4C3B', 14);
        this.spawnPopup(x, 104, ev.text, '#EC4C3B', ev.subText ?? undefined);
      } else if (ev.kind === 'vip') {
        this.audio.coinChime(this.streak + 2);
        this.burstCelebration(x, 130, '#F4C44E', 18);
        this.spawnPopup(x, 114, ev.text, '#D98B1E', ev.subText ?? undefined);
      } else if (ev.kind === 'serve') {
        this.audio.coinChime(this.streak + 1);
        this.burstCelebration(x, 134, '#75BC88', 9);
        this.spawnPopup(x, 118, ev.text, '#4B342B', ev.subText ?? undefined);
      } else if (ev.kind === 'happy_hour') {
        if (isGuest) {
          this.bannerText = 'HAPPY HOUR: 2X FIRE & ICE!';
          this.bannerSub = 'Combo hot Buldak + cold Milktea for double bonus tips!';
          this.bannerTimer = 4.2;
          this.happyHourLeft = HAPPY_HOUR_DURATION_SEC;
        }
        this.audio.fireIceChord();
        this.burstCelebration(this.canvasW / 2, this.canvasH * 0.38, '#F4C44E', 22);
      } else if (ev.kind === 'tray_add') {
        this.audio.cupSeal();
      }
    }

    this.emitSnapshot();
  }

  public startCoopShiftLocal(
    mode: GameMode,
    day: number,
    initialCustomers?: Customer[],
    difficulty?: DifficultyId
  ): void {
    if (this.coopHooks && difficulty) {
      this.coopHooks.difficulty = difficulty;
    }
    this.startShift(mode, day, true, initialCustomers);
  }

  /** Builds initial Co-op customer & shift duration without starting engine simulation prematurely. */
  public buildInitialCoopShiftSeed(
    mode: GameMode,
    day: number,
    difficulty: DifficultyId
  ): { customers: Customer[]; shiftDuration: number } {
    const effDay = mode === 'endless' ? 15 : Math.max(1, Math.min(15, day));
    const dayDef = getDayDef(effDay);
    const shiftDuration = mode === 'endless' ? 99999 : dayDef.durationSec;

    const wantGirl = true;
    const pool = REGULAR_CHARACTERS.filter((c) => c.gender === (wantGirl ? 'girl' : 'boy'));
    const profile = pool[Math.floor(Math.random() * pool.length)];
    const shade = YELLOW_SHADES[Math.floor(Math.random() * YELLOW_SHADES.length)];
    const diff = DIFFICULTIES[difficulty];

    const savedMode = this.mode;
    this.mode = mode;
    const orders = this.generateOrder(
      effDay,
      false,
      mode === 'endless' ? 0.65 : dayDef.multiItemChance
    );
    this.mode = savedMode;

    const basePatience = mode === 'endless' ? 88 : dayDef.basePatienceSec;
    const extraItemBonus = Math.max(0, orders.length - 1) * 24;
    const totalPatience = Math.round((basePatience + extraItemBonus) * diff.patienceMult);

    const customer: Customer = {
      id: this.nextId('cust'),
      slotIndex: Math.floor(Math.random() * 4),
      characterId: profile.id,
      name: profile.name,
      gender: profile.gender,
      outfitShade: shade.main,
      outfitShadeDark: shade.dark,
      hairColor: profile.hairColor,
      orders,
      patience: totalPatience,
      maxPatience: totalPatience,
      spawnTime: 0,
      entering: 0,
      leaving: 'none',
      leaveTimer: 0,
      blinkTimer: 2.2,
      isBlinking: false,
      spicyTimer: 0,
      happyTimer: 0,
      noteText: null,
      noteTimer: 0,
      lastServedKind: null,
      lastServedAt: null,
      fireIceAwarded: false,
    };

    return { customers: [customer], shiftDuration };
  }

  public startShift(
    mode: GameMode,
    day = 1,
    isCoop = false,
    seedCustomers?: Customer[]
  ): void {
    this.audio.unlock();
    this.mode = mode;
    this.day = mode === 'endless' ? 15 : Math.max(1, Math.min(15, day));
    const dayDef = getDayDef(this.day);

    this.shiftDuration = mode === 'endless' ? 99999 : dayDef.durationSec;
    this.shiftTimeLeft = this.shiftDuration;
    this.shiftElapsed = 0;
    this.spawnTimer = 1.0;
    this.nextCustomerCount = 0;
    this.genderBalance = 0;

    this.happyHourTriggered = false;
    this.happyHourActive = false;
    this.happyHourLeft = 0;
    this.nextEndlessHappyHour = 48;

    this.coinsEarned = 0;
    this.tipsEarned = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.servedCustomers = 0;
    this.missedCustomers = 0;
    this.fireIceCount = 0;
    this.sweetSpots = 0;
    this.mochiServed = 0;
    this.newMilestonesThisShift = [];

    const effDiff = DIFFICULTIES[this.getEffectiveDifficulty()];
    this.bannerText = mode === 'endless' ? 'Endless Cozy Rush!' : `Day ${this.day}: ${dayDef.title}`;
    this.bannerSub =
      mode === 'endless'
        ? effDiff.noEndlessDecay
          ? 'Cozy mode · Zero patience decay · Pause anytime to save'
          : `${effDiff.label} · Pause anytime to finish & save`
        : dayDef.unlocks.length > 0 && this.day > 1
        ? `New: ${dayDef.unlocks.join(' · ')}`
        : 'Serve orders to earn 3 cozy stars!';
    this.bannerTimer = 3.2;

    this.customers = [];
    this.tray = [];
    this.lastWrongTrayId = null;
    this.boba = this.createEmptyBoba();
    this.buldak = this.createEmptyBuldak();
    this.baskets = [this.createEmptyBasket(0), this.createEmptyBasket(1)];

    this.particles.forEach((p) => (p.active = false));
    this.popups.forEach((p) => (p.active = false));

    this.isPlaying = true;
    this.isPaused = false;

    // Immediately welcome the first cozy customer (skip when guest receives from host)
    if (isCoop && seedCustomers) {
      this.customers = seedCustomers.map((c) => ({ ...c, orders: c.orders.map((o) => ({ ...o })) }));
    } else if (!isCoop || this.coopHooks?.role === 'host') {
      this.spawnCustomer();
    }
    this.emitSnapshot();
  }

  public setPaused(paused: boolean): void {
    if (!this.isPlaying) return;
    this.isPaused = paused;
    if (paused) {
      this.releaseStuckInputs();
    }
    this.emitSnapshot();
  }

  public releaseStuckInputs(): void {
    if (this.boba.pourHolding) {
      this.boba.pourHolding = false;
      this.audio.stopPour();
    }
  }

  public togglePause(): void {
    this.setPaused(!this.isPaused);
  }

  public quitToTitle(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.boba.pourHolding = false;
    this.audio.stopPour();
    this.emitSnapshot();
  }

  public finishAndSaveShift(): void {
    if (!this.isPlaying) return;
    this.endShift();
  }

  private getEffectiveDay(): number {
    return this.mode === 'endless' ? 15 : this.day;
  }

  private endShift(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.boba.pourHolding = false;
    this.audio.stopPour();

    const save = this.getSave();
    const isEndless = this.mode === 'endless';
    let starsEarned = 0;
    let previousStars = 0;
    let isNewHighScore = false;
    let newlyUnlockedDay: number | null = null;

    if (isEndless) {
      isNewHighScore = this.score > save.endlessHighScore;
      this.updateSave((prev) => ({
        ...prev,
        coins: prev.coins + this.coinsEarned,
        endlessHighScore: Math.max(prev.endlessHighScore, this.score),
        endlessBestStreak: Math.max(prev.endlessBestStreak, this.bestStreak),
        endlessTotalServed: prev.endlessTotalServed + this.servedCustomers,
      }));
    } else {
      const def = getDayDef(this.day);
      previousStars = save.dayStars[this.day] ?? 0;
      starsEarned =
        this.score >= def.starGoals[2]
          ? 3
          : this.score >= def.starGoals[1]
          ? 2
          : this.score >= def.starGoals[0]
          ? 1
          : 1; // Finishing a full cozy day shift always grants at least 1 encouraging star!
      const nextBestStars = Math.max(previousStars, starsEarned);
      const canUnlockNext = this.day < 15 && this.day + 1 > save.highestUnlockedDay;
      if (canUnlockNext) newlyUnlockedDay = this.day + 1;

      this.updateSave((prev) => ({
        ...prev,
        coins: prev.coins + this.coinsEarned,
        dayStars: { ...prev.dayStars, [this.day]: nextBestStars },
        highestUnlockedDay: newlyUnlockedDay
          ? Math.max(prev.highestUnlockedDay, newlyUnlockedDay)
          : prev.highestUnlockedDay,
      }));
      this.audio.starFanfare(starsEarned);
    }

    this.onShiftEnd({
      mode: this.mode,
      day: this.day,
      difficulty: save.difficulty,
      starsEarned,
      previousStars,
      coinsEarned: this.coinsEarned,
      tipsEarned: this.tipsEarned,
      score: this.score,
      isNewHighScore,
      servedCustomers: this.servedCustomers,
      missedCustomers: this.missedCustomers,
      fireIceCount: this.fireIceCount,
      sweetSpots: this.sweetSpots,
      bestStreak: this.bestStreak,
      mochiServed: this.mochiServed,
      newlyUnlockedDay,
      newMilestones: [...this.newMilestonesThisShift],
    });
    this.emitSnapshot();
  }

  private fixedUpdate(dt: number): void {
    const save = this.getSave();
    const diff = DIFFICULTIES[this.getEffectiveDifficulty()];
    const dayDef = getDayDef(this.day);
    let dirty = false;
    let hostHappyHourEvent = false;
    let hostSyncUrgent = false;

    this.shiftElapsed += dt;

    const isCoop = this.coopHooks !== null;
    const isCoopGuest = this.coopHooks?.role === 'guest';
    const isCoopHost = this.coopHooks?.role === 'host';

    // Campaign timer ALWAYS finishes cleanly when shiftTimeLeft reaches 0 (never heart-loss!)
    if (this.mode === 'campaign' && !isCoopGuest) {
      this.shiftTimeLeft = Math.max(0, this.shiftTimeLeft - dt);
      if (this.shiftTimeLeft <= 0) {
        if (isCoopHost && this.coopHooks) {
          // Stop local simulation and trigger authoritative Firestore 'finished' transition once
          this.isPlaying = false;
          this.isPaused = false;
          this.boba.pourHolding = false;
          this.audio.stopPour();
          this.coopHooks.onShiftFinish();
          this.emitSnapshot();
          return;
        }
        this.endShift();
        return;
      }
    }

    // Happy Hour mid-shift event on Day 3+ and Endless Mode (Host authoritative in Co-op)
    if (!isCoopGuest && this.mode === 'campaign' && dayDef.happyHour && !this.happyHourTriggered) {
      if (this.shiftElapsed >= dayDef.durationSec * 0.45) {
        this.triggerHappyHour();
        dirty = true;
        hostSyncUrgent = true;
        hostHappyHourEvent = true;
      }
    } else if (!isCoopGuest && this.mode === 'endless' && !this.happyHourActive) {
      if (this.shiftElapsed >= this.nextEndlessHappyHour) {
        this.triggerHappyHour();
        this.nextEndlessHappyHour = this.shiftElapsed + 65;
        dirty = true;
        hostSyncUrgent = true;
        hostHappyHourEvent = true;
      }
    }

    if (this.happyHourActive) {
      this.happyHourLeft -= dt;
      if (this.happyHourLeft <= 0) {
        this.happyHourActive = false;
        this.happyHourLeft = 0;
        dirty = true;
        hostSyncUrgent = true;
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSub = null;
        dirty = true;
      }
    }

    if (this.wrongTimer > 0) {
      this.wrongTimer -= dt;
      if (this.wrongTimer <= 0) {
        this.lastWrongTrayId = null;
        dirty = true;
      }
    }

    // Ambient Sakura petals
    if (save.equippedBackdrop === 'sakura') {
      this.petalTimer -= dt;
      if (this.petalTimer <= 0) {
        this.petalTimer = 0.48;
        this.spawnParticle({
          x: Math.random() * this.canvasW,
          y: -10,
          vx: -18 + Math.random() * 24,
          vy: 24 + Math.random() * 18,
          size: 5 + Math.random() * 3,
          maxLife: 7.5,
          color: Math.random() > 0.4 ? '#F7B7C8' : '#FFE0E8',
          shape: 'petal',
          vRot: (Math.random() - 0.5) * 2.5,
        });
      }
    }

    // Customer spawner (Host authoritative in Co-op!)
    const maxConcurrent = this.mode === 'endless' ? 4 : dayDef.maxConcurrent;
    const activeCustomers = this.customers.filter((c) => c.leaving === 'none');
    let hostStreakReset = false;
    if (!isCoopGuest && activeCustomers.length < maxConcurrent) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnCustomer();
        const baseInterval = this.mode === 'endless' ? 6.6 : dayDef.spawnIntervalSec;
        this.spawnTimer = baseInterval * diff.spawnIntervalMult * (0.9 + Math.random() * 0.25);
        dirty = true;
        hostSyncUrgent = true;
      }
    }

    // Update customers
    const zeroDecay = this.mode === 'endless' && diff.noEndlessDecay;
    const toRemove: string[] = [];

    for (const c of this.customers) {
      c.entering = Math.min(1, c.entering + dt * 3.2);
      if (c.spicyTimer > 0) c.spicyTimer = Math.max(0, c.spicyTimer - dt);
      if (c.happyTimer > 0) c.happyTimer = Math.max(0, c.happyTimer - dt);
      if (c.noteTimer > 0) {
        c.noteTimer -= dt;
        if (c.noteTimer <= 0) c.noteText = null;
      }

      // Natural blinking
      c.blinkTimer -= dt;
      if (c.blinkTimer <= 0) {
        c.isBlinking = !c.isBlinking;
        c.blinkTimer = c.isBlinking ? 0.14 : 2.3 + Math.random() * 2.8;
      }

      if (c.leaving !== 'none') {
        c.leaveTimer += dt;
        if (c.leaveTimer >= 0.72) toRemove.push(c.id);
        continue;
      }

      if (!zeroDecay && !isCoopGuest) {
        c.patience = Math.max(0, c.patience - dt);
        if (c.patience <= 0) {
          c.leaving = 'sigh';
          c.leaveTimer = 0;
          this.missedCustomers += 1;
          this.streak = 0;
          this.spawnPopup(this.getCustomerScreenX(c), 110, 'Maybe next time…', '#EC4C3B');
          dirty = true;
          hostSyncUrgent = true;
          hostStreakReset = true;
        }
      }
    }

    if (toRemove.length > 0 && !isCoopGuest) {
      this.customers = this.customers.filter((c) => !toRemove.includes(c.id));
      dirty = true;
      hostSyncUrgent = true;
    }

    // Quota-friendly Host sync: discrete events or calm 2.5s heartbeat
    if (isCoop && isCoopHost && this.coopHooks) {
      this.coopSyncTimer += dt;
      if (hostSyncUrgent || this.coopSyncTimer >= 2.5) {
        this.coopSyncTimer = 0;
        const ev: CoopLastEvent | undefined = hostHappyHourEvent
          ? {
              id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              kind: 'happy_hour',
              text: 'HAPPY HOUR: 2X FIRE & ICE!',
              byName: this.coopHooks.myName,
            }
          : undefined;
        this.coopHooks.onHostSync({
          shiftTimeLeft: this.shiftTimeLeft,
          happyHourActive: this.happyHourActive,
          customers: this.getCustomersCopy(),
          missedCustomers: this.missedCustomers,
          ...(hostStreakReset ? { streakReset: true } : {}),
          ...(ev ? { lastEvent: ev } : {}),
        });
      }
    }

    // Boba hold-to-pour update (runs smoothly at 60 FPS outside React!)
    if (this.boba.step === 'pouring' && this.boba.pourHolding) {
      const pourSpeed = 0.52 * (1 + save.upgrades.teaSpeed * 0.22);
      this.boba.pourLevel = Math.min(1, this.boba.pourLevel + dt * pourSpeed);
      this.audio.updatePourPitch(this.boba.pourLevel);
      if (this.boba.pourLevel >= 1) {
        this.releaseTeaPour();
        dirty = true;
      }
    }

    // Buldak pot boiling update
    if (this.buldak.step === 'boiling') {
      const speedMult = 1 + save.upgrades.potSpeed * 0.22;
      if (!this.buldak.isAlDente) {
        this.buldak.boilProgress = Math.min(1, this.buldak.boilProgress + dt * 0.28 * speedMult);
        if (this.buldak.boilProgress >= this.buldak.alDenteMin) {
          this.buldak.isAlDente = true;
          this.buldak.burnTimer = 0;
          this.audio.alDente();
          dirty = true;
        }
      } else {
        const graceSec = 8.5 + save.upgrades.antiBurn * 4.5;
        this.buldak.burnTimer += dt;
        this.buldak.boilProgress = Math.min(1, this.buldak.alDenteMin + (this.buldak.burnTimer / graceSec) * 0.22);
        if (this.buldak.burnTimer >= graceSec) {
          this.buldak.step = 'burnt';
          this.audio.burnBuzz();
          dirty = true;
        }
      }
    }

    // Snack fryer baskets update
    const unlockedBaskets = save.upgrades.extraBasket > 0 ? 2 : 1;
    for (let i = 0; i < unlockedBaskets; i++) {
      const b = this.baskets[i];
      if (!b.snack || b.burnt) continue;
      if (!b.ready) {
        const snackDef = getSnack(b.snack);
        b.progress = Math.min(1, b.progress + dt / snackDef.cookSeconds);
        if (b.progress >= 1) {
          b.ready = true;
          b.burnTimer = 0;
          this.audio.fryReady();
          dirty = true;
        }
      } else {
        const graceSec = 10.5 + save.upgrades.antiBurn * 4.5;
        b.burnTimer += dt;
        if (b.burnTimer >= graceSec) {
          b.burnt = true;
          this.audio.burnBuzz();
          dirty = true;
        }
      }
    }

    // Update particles & floating popups
    this.updateParticles(dt);

    // Coarse timer snapshot emission (~4 Hz) strictly for HUD clock & Happy Hour countdown
    this.hudEmitTimer += dt;
    if (dirty || this.hudEmitTimer >= 0.25) {
      this.hudEmitTimer = 0;
      this.emitSnapshot();
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'circle' || p.shape === 'star' || p.shape === 'heart') {
        p.vy += 120 * dt;
      } else if (p.shape === 'petal') {
        p.vx += Math.sin(this.elapsedRealTime * 2 + i) * 14 * dt;
      }
      p.rotation += p.vRot * dt;
    }

    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.96;
    }
  }

  private triggerHappyHour(): void {
    this.happyHourTriggered = true;
    this.happyHourActive = true;
    this.happyHourLeft = HAPPY_HOUR_DURATION_SEC;
    this.bannerText = 'HAPPY HOUR: 2X FIRE & ICE!';
    this.bannerSub = 'Combo hot Buldak + cold Milktea for double bonus tips!';
    this.bannerTimer = 4.2;
    this.audio.fireIceChord();
    this.burstCelebration(this.canvasW / 2, this.canvasH * 0.38, '#F4C44E', 22);
  }

  private spawnCustomer(): void {
    const usedSlots = new Set(this.customers.map((c) => c.slotIndex));
    const freeSlots = [0, 1, 2, 3].filter((s) => !usedSlots.has(s));
    if (freeSlots.length === 0) return;
    const slotIndex = freeSlots[Math.floor(Math.random() * freeSlots.length)];

    this.nextCustomerCount += 1;
    const isMochi = this.nextCustomerCount % 5 === 3; // recurring VIP!

    let profile;
    if (isMochi) {
      profile = MOCHI_PROFILE;
    } else {
      // Even mix of girls and boys
      const wantGirl = this.genderBalance <= 0;
      const pool = REGULAR_CHARACTERS.filter((c) => c.gender === (wantGirl ? 'girl' : 'boy'));
      profile = pool[Math.floor(Math.random() * pool.length)];
      this.genderBalance += wantGirl ? 1 : -1;
    }

    const shade = YELLOW_SHADES[Math.floor(Math.random() * YELLOW_SHADES.length)];
    const dayDef = getDayDef(this.day);
    const diff = DIFFICULTIES[this.getEffectiveDifficulty()];
    const effDay = this.getEffectiveDay();

    // Generate 1–3 cozy order items based on day progression
    const orders = this.generateOrder(effDay, isMochi, this.mode === 'endless' ? 0.65 : dayDef.multiItemChance);
    const basePatience = this.mode === 'endless' ? 88 : dayDef.basePatienceSec;
    const extraItemBonus = Math.max(0, orders.length - 1) * 24;
    const totalPatience = Math.round((basePatience + extraItemBonus) * diff.patienceMult);

    const customer: Customer = {
      id: this.nextId('cust'),
      slotIndex,
      characterId: profile.id,
      name: profile.name,
      gender: profile.gender,
      outfitShade: isMochi ? '#F6C84C' : shade.main,
      outfitShadeDark: isMochi ? '#D6A227' : shade.dark,
      hairColor: profile.hairColor,
      orders,
      patience: totalPatience,
      maxPatience: totalPatience,
      spawnTime: this.shiftElapsed,
      entering: 0,
      leaving: 'none',
      leaveTimer: 0,
      blinkTimer: 1.8 + Math.random() * 2.5,
      isBlinking: false,
      spicyTimer: 0,
      happyTimer: 0,
      noteText: null,
      noteTimer: 0,
      lastServedKind: null,
      lastServedAt: null,
      fireIceAwarded: false,
    };

    this.customers.push(customer);
    if (isMochi) {
      this.audio.vipChime();
      this.burstCelebration(this.getCustomerScreenX(customer), 100, '#F4C44E', 14);
    } else {
      this.audio.arrivalBell();
    }
  }

  private generateOrder(effDay: number, isMochi: boolean, multiChance: number): OrderSlot[] {
    const isEndless = this.mode === 'endless';
    const unlockedTeas = getUnlocked(TEAS, effDay, isEndless);
    const unlockedSinkers = getUnlocked(SINKERS, effDay, isEndless);
    const unlockedSauces = getUnlocked(SAUCES, effDay, isEndless);
    const unlockedToppings = getUnlocked(TOPPINGS, effDay, isEndless);
    const unlockedSnacks = getUnlocked(SNACKS, effDay, isEndless);

    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

    const makeBoba = (): OrderRecipe => ({
      kind: 'boba',
      tea: pick(unlockedTeas).id,
      sinker: pick(unlockedSinkers).id,
      ice: Math.random() > 0.22,
    });

    const makeBuldak = (): OrderRecipe => ({
      kind: 'buldak',
      sauce: pick(unlockedSauces).id,
      topping: pick(unlockedToppings).id,
    });

    const makeSnack = (): OrderRecipe => ({
      kind: 'snack',
      snack: pick(unlockedSnacks).id,
    });

    const items: OrderRecipe[] = [];
    if (isMochi) {
      // Mochi loves a cozy Fire & Ice duo!
      items.push(makeBoba(), makeBuldak());
    } else if (Math.random() < multiChance) {
      // Great chance of a Fire & Ice pair!
      items.push(makeBoba(), makeBuldak());
      if (unlockedSnacks.length > 0 && Math.random() < 0.35) {
        items.push(makeSnack());
      }
    } else {
      const roll = Math.random();
      if (roll < 0.48) items.push(makeBoba());
      else if (roll < 0.86 || unlockedSnacks.length === 0) items.push(makeBuldak());
      else items.push(makeSnack());
    }

    return items.map((recipe) => ({
      id: this.nextId('ord'),
      recipe,
      served: false,
    }));
  }

  private getCustomerScreenX(customer: Customer): number {
    const marginX = Math.max(85, this.canvasW * 0.12);
    const usableW = Math.max(240, this.canvasW - marginX * 2);
    return marginX + customer.slotIndex * (usableW / 3);
  }

  // ==================== BOBA BAR ACTIONS ====================
  public bobaPlaceCup(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step !== 'empty') return;
    this.audio.bobaPop();
    this.boba = this.createEmptyBoba();
    this.boba.step = 'cup';
    this.emitSnapshot();
  }

  public bobaSelectSinker(sinker: SinkerId): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step === 'empty') {
      this.boba = this.createEmptyBoba();
      this.boba.step = 'cup';
    }
    if (this.boba.step === 'cup' || this.boba.step === 'pouring') {
      this.boba.sinker = sinker;
      this.audio.bobaPop();
      this.emitSnapshot();
    }
  }

  public bobaToggleIce(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step === 'empty' || this.boba.step === 'ready') return;
    this.boba.ice = !this.boba.ice;
    this.audio.iceClink();
    this.emitSnapshot();
  }

  public bobaStartPour(tea: TeaId): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step === 'empty') {
      this.boba = this.createEmptyBoba();
      this.boba.step = 'cup';
    }
    if (this.boba.step !== 'cup' && this.boba.step !== 'pouring') return;
    if (!this.boba.sinker) {
      // Friendly auto-default to Tapioca Pearls so flow never stalls
      this.boba.sinker = 'tapioca';
    }
    this.boba.tea = tea;
    this.boba.step = 'pouring';
    this.boba.pourHolding = true;
    this.audio.startPour();
    this.emitSnapshot();
  }

  public releaseTeaPour(): void {
    if (!this.boba.pourHolding) return;
    this.boba.pourHolding = false;
    this.audio.stopPour();

    const lvl = this.boba.pourLevel;
    const hit = lvl >= this.boba.sweetSpotMin && lvl <= this.boba.sweetSpotMax;
    this.boba.sweetSpotHit = hit;

    if (hit) {
      this.sweetSpots += 1;
      this.bumpStat('totalSweetSpots', 1);
      this.spawnPopup(this.canvasW * 0.25, this.canvasH * 0.65, 'SWEET SPOT! ✨', '#75BC88');
      this.audio.coinChime(2);
    }

    // Auto-Sealer Lv2 auto-seals cups poured in the sweet spot!
    const sealerLv = this.getSave().upgrades.autoSealer;
    if (hit && sealerLv >= 2 && this.tray.length < MAX_TRAY) {
      this.boba.swirlProgress = 1;
      this.boba.step = 'ready';
      this.bobaSeal();
      return;
    }

    if (lvl >= 0.25) {
      this.boba.step = 'swirl';
    } else {
      this.boba.step = 'pouring';
    }
    this.emitSnapshot();
  }

  public bobaSwirl(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step !== 'swirl') return;
    const sealerLv = this.getSave().upgrades.autoSealer;
    const step = sealerLv >= 1 ? 0.5 : 0.34;
    this.boba.swirlClicks += 1;
    this.boba.swirlProgress = Math.min(1, this.boba.swirlProgress + step);
    this.audio.swirl();
    if (this.boba.swirlProgress >= 1) {
      this.boba.step = 'ready';
    }
    this.emitSnapshot();
  }

  public bobaSeal(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.boba.step !== 'ready' && this.boba.step !== 'swirl') return;
    if (!this.boba.tea || !this.boba.sinker) return;
    if (this.tray.length >= MAX_TRAY) {
      this.spawnPopup(this.canvasW / 2, this.canvasH - 36, 'Tray is full!', '#EC4C3B');
      this.audio.softWrong();
      return;
    }

    const trayItem: TrayItem = {
      id: `${this.nextId(`tray_${this.coopHooks?.role ?? 's'}`)}_${Math.random().toString(36).slice(2, 5)}`,
      recipe: {
        kind: 'boba',
        tea: this.boba.tea,
        sinker: this.boba.sinker,
        ice: this.boba.ice,
      },
      qualityBonus: this.boba.sweetSpotHit,
      createdAt: this.shiftElapsed,
      ...(this.coopHooks ? { madeByName: this.coopHooks.myName } : {}),
    };
    this.tray.push(trayItem);
    this.coopHooks?.onTrayAdd(trayItem);
    this.audio.cupSeal();
    this.boba = this.createEmptyBoba();
    this.emitSnapshot();
  }

  public bobaDiscard(): void {
    this.boba.pourHolding = false;
    this.audio.stopPour();
    this.boba = this.createEmptyBoba();
    this.audio.trashWhoosh();
    this.emitSnapshot();
  }

  // ==================== BULDAK POT ACTIONS ====================
  public buldakBoilOrDrain(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.buldak.step === 'empty') {
      this.buldak = this.createEmptyBuldak();
      this.buldak.step = 'boiling';
      this.audio.boilStart();
      this.emitSnapshot();
    } else if (this.buldak.step === 'boiling') {
      if (this.buldak.isAlDente) {
        this.buldak.hitAlDente = true;
        this.buldak.step = 'drained';
        this.audio.drain();
        this.spawnPopup(this.canvasW * 0.52, this.canvasH * 0.65, 'AL DENTE! ✨', '#75BC88');
        this.emitSnapshot();
      } else if (this.buldak.boilProgress >= 0.45) {
        this.buldak.hitAlDente = false;
        this.buldak.step = 'drained';
        this.audio.drain();
        this.emitSnapshot();
      }
    } else if (this.buldak.step === 'burnt') {
      this.buldakDiscard();
    }
  }

  public buldakSelectSauce(sauce: SauceId): void {
    if (!this.isPlaying || this.isPaused) return;
    if (
      this.buldak.step !== 'drained' &&
      this.buldak.step !== 'sauced' &&
      this.buldak.step !== 'swirled'
    ) {
      return;
    }
    const changed = this.buldak.sauce !== sauce;
    this.buldak.sauce = sauce;
    if (this.buldak.step === 'swirled' && changed) {
      this.buldak.swirlProgress = 0;
      this.buldak.step = 'sauced';
    } else if (this.buldak.step === 'drained') {
      this.buldak.step = 'sauced';
    }
    const def = getSauce(sauce);
    this.audio.sauceSizzle(def.spiceLevel);
    if (def.spiceLevel >= 3) {
      this.burstFlames(this.canvasW * 0.5, this.canvasH * 0.72, 12);
    }
    this.emitSnapshot();
  }

  public buldakSwirl(amount = 0.25): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.buldak.step !== 'sauced') return;
    this.buldak.swirlProgress = Math.min(1, this.buldak.swirlProgress + amount);
    if (amount >= 0.2) this.audio.swirl();
    if (this.buldak.swirlProgress >= 1) {
      this.buldak.step = 'swirled';
    }
    this.emitSnapshot();
  }

  public buldakSelectTopping(topping: ToppingId): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.buldak.step !== 'swirled' && this.buldak.step !== 'sauced') return;
    this.buldak.topping = topping;
    this.audio.bobaPop();
    this.emitSnapshot();
  }

  public buldakPlate(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.buldak.step !== 'swirled' || !this.buldak.sauce) return;
    if (this.tray.length >= MAX_TRAY) {
      this.spawnPopup(this.canvasW / 2, this.canvasH - 36, 'Tray is full!', '#EC4C3B');
      this.audio.softWrong();
      return;
    }

    const trayItem: TrayItem = {
      id: `${this.nextId(`tray_${this.coopHooks?.role ?? 's'}`)}_${Math.random().toString(36).slice(2, 5)}`,
      recipe: {
        kind: 'buldak',
        sauce: this.buldak.sauce,
        topping: this.buldak.topping,
      },
      qualityBonus: this.buldak.hitAlDente,
      createdAt: this.shiftElapsed,
      ...(this.coopHooks ? { madeByName: this.coopHooks.myName } : {}),
    };
    this.tray.push(trayItem);
    this.coopHooks?.onTrayAdd(trayItem);
    this.audio.cupSeal();
    this.buldak = this.createEmptyBuldak();
    this.emitSnapshot();
  }

  public buldakDiscard(): void {
    this.buldak = this.createEmptyBuldak();
    this.audio.trashWhoosh();
    this.emitSnapshot();
  }

  // ==================== SNACK FRYER ACTIONS ====================
  public fryerDropSnack(snack: SnackId): void {
    if (!this.isPlaying || this.isPaused) return;
    const unlockedCount = this.getSave().upgrades.extraBasket > 0 ? 2 : 1;
    const openBasket = this.baskets.slice(0, unlockedCount).find((b) => b.snack === null);
    if (!openBasket) {
      this.spawnPopup(this.canvasW * 0.78, this.canvasH - 36, 'Fryer busy!', '#D99B52');
      this.audio.softWrong();
      return;
    }
    openBasket.snack = snack;
    openBasket.progress = 0;
    openBasket.ready = false;
    openBasket.burnt = false;
    openBasket.burnTimer = 0;
    this.audio.fryDrop();
    this.emitSnapshot();
  }

  public fryerCollect(basketIdx: number): void {
    if (!this.isPlaying || this.isPaused) return;
    const b = this.baskets[basketIdx];
    if (!b || !b.snack) return;

    if (b.burnt) {
      this.baskets[basketIdx] = this.createEmptyBasket(basketIdx);
      this.audio.trashWhoosh();
      this.emitSnapshot();
      return;
    }

    if (!b.ready) return;

    if (this.tray.length >= MAX_TRAY) {
      this.spawnPopup(this.canvasW / 2, this.canvasH - 36, 'Tray is full!', '#EC4C3B');
      this.audio.softWrong();
      return;
    }

    const trayItem: TrayItem = {
      id: `${this.nextId(`tray_${this.coopHooks?.role ?? 's'}`)}_${Math.random().toString(36).slice(2, 5)}`,
      recipe: { kind: 'snack', snack: b.snack },
      qualityBonus: true,
      createdAt: this.shiftElapsed,
      ...(this.coopHooks ? { madeByName: this.coopHooks.myName } : {}),
    };
    this.tray.push(trayItem);
    this.coopHooks?.onTrayAdd(trayItem);
    this.baskets[basketIdx] = this.createEmptyBasket(basketIdx);
    this.audio.cupSeal();
    this.emitSnapshot();
  }

  // ==================== SERVING TRAY & MATCHING ====================
  private recipesMatch(a: OrderRecipe, b: OrderRecipe): boolean {
    if (a.kind !== b.kind) return false;
    if (a.kind === 'boba' && b.kind === 'boba') {
      return a.tea === b.tea && a.sinker === b.sinker && a.ice === b.ice;
    }
    if (a.kind === 'buldak' && b.kind === 'buldak') {
      return a.sauce === b.sauce && a.topping === b.topping;
    }
    if (a.kind === 'snack' && b.kind === 'snack') {
      return a.snack === b.snack;
    }
    return false;
  }

  public serveTrayItem(trayId: string): void {
    if (!this.isPlaying || this.isPaused) return;
    const item = this.tray.find((t) => t.id === trayId);
    if (!item) return;

    // Pick waiting customer with lowest remaining patience who wants this exact item
    const candidates = this.customers
      .filter(
        (c) =>
          c.leaving === 'none' &&
          c.orders.some((o) => !o.served && this.recipesMatch(o.recipe, item.recipe))
      )
      .sort((a, b) => a.patience - b.patience);

    if (candidates.length === 0) {
      this.lastWrongTrayId = trayId;
      this.wrongTimer = 0.45;
      this.audio.softWrong();

      let hint = 'No matching order!';
      const waiting = this.customers.filter((c) => c.leaving === 'none');
      if (item.recipe.kind === 'boba') {
        const bobaItem = item.recipe;
        const iceMismatch = waiting.some((c) =>
          c.orders.some(
            (o) =>
              !o.served &&
              o.recipe.kind === 'boba' &&
              o.recipe.tea === bobaItem.tea &&
              o.recipe.sinker === bobaItem.sinker &&
              o.recipe.ice !== bobaItem.ice
          )
        );
        if (iceMismatch) {
          hint = bobaItem.ice ? 'Customer wants No Ice!' : 'Customer wants Ice!';
        }
      } else if (item.recipe.kind === 'buldak') {
        const buldakItem = item.recipe;
        const topMismatch = waiting.some((c) =>
          c.orders.some(
            (o) =>
              !o.served &&
              o.recipe.kind === 'buldak' &&
              o.recipe.sauce === buldakItem.sauce &&
              o.recipe.topping !== buldakItem.topping
          )
        );
        if (topMismatch) {
          hint = 'Different topping wanted!';
        }
      }
      this.spawnPopup(this.canvasW / 2, this.canvasH - 38, hint, '#EC4C3B');
      this.emitSnapshot();
      return;
    }

    this.deliverToCustomer(candidates[0], item);
  }

  public discardTrayItem(trayId: string): void {
    if (!this.isPlaying || this.isPaused) return;
    this.tray = this.tray.filter((t) => t.id !== trayId);
    this.coopHooks?.onTrayDiscard(trayId);
    this.audio.trashWhoosh();
    this.emitSnapshot();
  }

  public handleCanvasClick(x: number, y: number): void {
    if (!this.isPlaying || this.isPaused) return;
    for (const hb of this.hitBoxes) {
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        const cust = this.customers.find((c) => c.id === hb.customerId && c.leaving === 'none');
        if (!cust) continue;
        // Find matching tray item
        const match = this.tray.find((t) =>
          cust.orders.some((o) => !o.served && this.recipesMatch(o.recipe, t.recipe))
        );
        if (match) {
          this.deliverToCustomer(cust, match);
        } else {
          this.audio.softWrong();
          this.spawnPopup(this.getCustomerScreenX(cust), 118, 'Need matching item!', '#D99B52');
        }
        return;
      }
    }
  }

  public handleCanvasMove(x: number, y: number): boolean {
    let found: string | null = null;
    for (const hb of this.hitBoxes) {
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        found = hb.customerId;
        break;
      }
    }
    this.hoveredCustomerId = found;
    return found !== null;
  }

  private deliverToCustomer(customer: Customer, item: TrayItem): void {
    const slot = customer.orders.find((o) => !o.served && this.recipesMatch(o.recipe, item.recipe));
    if (!slot) return;

    // In Online Co-op, delegate serving to the atomic Firestore transaction
    if (this.coopHooks) {
      this.coopHooks.onServeAttempt(customer.id, item);
      return;
    }

    slot.served = true;
    slot.servedAt = this.shiftElapsed;
    this.tray = this.tray.filter((t) => t.id !== item.id);

    const save = this.getSave();
    const tipMult = getTotalTipMultiplier(save.difficulty, save.upgrades.tipJar, save.stickers);

    // Base dish price
    let basePrice = 14;
    if (item.recipe.kind === 'boba') {
      basePrice = getTea(item.recipe.tea).price + getSinker(item.recipe.sinker).price;
      this.bumpStat('totalDrinks', 1);
    } else if (item.recipe.kind === 'buldak') {
      const sauceDef = getSauce(item.recipe.sauce);
      basePrice = sauceDef.price + getTopping(item.recipe.topping).price;
      customer.spicyTimer = 3.2;
      this.bumpStat('totalBuldak', 1);
      if (item.recipe.sauce === 'nuclear') {
        this.bumpStat('totalNuclear', 1);
        this.burstFlames(this.getCustomerScreenX(customer), 140, 10);
      }
    } else {
      basePrice = getSnack(item.recipe.snack).price;
      this.bumpStat('totalSnacks', 1);
    }

    const qualityBonus = item.qualityBonus ? 6 : 0;
    const isVip = customer.characterId === 'mochi';

    let tip = Math.round((4 + qualityBonus + (isVip ? 8 : 0)) * tipMult * (isVip ? 2 : 1));
    let fireIceTriggered = false;

    // Fire & Ice combo: hot Buldak + cold Milktea within 15s to same customer!
    if (
      !customer.fireIceAwarded &&
      customer.lastServedKind &&
      customer.lastServedAt !== null &&
      this.shiftElapsed - customer.lastServedAt <= FIRE_ICE_WINDOW_SEC &&
      ((customer.lastServedKind === 'boba' && item.recipe.kind === 'buldak') ||
        (customer.lastServedKind === 'buldak' && item.recipe.kind === 'boba'))
    ) {
      fireIceTriggered = true;
      customer.fireIceAwarded = true;
      this.fireIceCount += 1;
      const fiMult = this.happyHourActive ? 1.0 : 0.5; // +50% normal, 2x bonus during Happy Hour!
      tip += Math.round((basePrice + tip) * fiMult);
      this.bumpStat('totalFireIce', 1);
    }

    customer.lastServedKind = item.recipe.kind;
    customer.lastServedAt = this.shiftElapsed;
    customer.happyTimer = 1.6;

    const totalEarned = basePrice + tip;
    this.coinsEarned += totalEarned;
    this.tipsEarned += tip;
    this.score += totalEarned + (fireIceTriggered ? 25 : 0);

    const cx = this.getCustomerScreenX(customer);
    if (fireIceTriggered) {
      this.audio.fireIceChord();
      this.burstCelebration(cx, 128, '#5DA9E9', 16);
      this.burstCelebration(cx, 128, '#EC4C3B', 14);
      this.spawnPopup(
        cx,
        104,
        this.happyHourActive ? 'HAPPY FIRE & ICE! 2X' : 'FIRE & ICE! +50%',
        '#EC4C3B',
        `+${totalEarned} coins`
      );
    } else {
      this.audio.coinChime(this.streak + 1);
      this.burstCelebration(cx, 134, isVip ? '#F4C44E' : '#75BC88', isVip ? 16 : 9);
      this.spawnPopup(
        cx,
        118,
        `+${totalEarned}`,
        isVip ? '#D98B1E' : '#4B342B',
        isVip ? '2X VIP TIP!' : item.qualityBonus ? 'Perfect!' : undefined
      );
    }

    const allServed = customer.orders.every((o) => o.served);
    if (allServed) {
      customer.leaving = 'happy';
      customer.leaveTimer = 0;
      this.servedCustomers += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.bumpStat('totalCustomersServed', 1);
      this.bumpStat('maxCombo', this.streak, true);

      if (isVip) {
        this.mochiServed += 1;
        this.bumpStat('totalMochiServed', 1);
        customer.noteText = MOCHI_NOTES[Math.floor(Math.random() * MOCHI_NOTES.length)];
        customer.noteTimer = 3.6;
        // Keep Mochi lingering a touch longer so Madam Caitlin can read his sweet note!
        customer.leaveTimer = -1.6;
      }
    } else {
      // Partial serve grants +16s patience!
      customer.patience = Math.min(customer.maxPatience, customer.patience + 16);
      this.spawnPopup(cx, 146, '+16s calm', '#75BC88');
    }

    this.checkMilestones();
    this.emitSnapshot();
  }

  private bumpStat(
    key: keyof SaveData['stats'],
    delta: number,
    isMax = false
  ): void {
    this.updateSave((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        [key]: isMax ? Math.max(prev.stats[key], delta) : prev.stats[key] + delta,
      },
    }));
  }

  public recordCoopServeStats(recipe: OrderRecipe): void {
    if (recipe.kind === 'boba') {
      this.bumpStat('totalDrinks', 1);
    } else if (recipe.kind === 'buldak') {
      this.bumpStat('totalBuldak', 1);
      if (recipe.sauce === 'nuclear') {
        this.bumpStat('totalNuclear', 1);
      }
    } else {
      this.bumpStat('totalSnacks', 1);
    }
    this.checkMilestones();
  }

  public recordCoopFinishStats(room: CoopRoomDoc): void {
    this.updateSave((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        totalCustomersServed: prev.stats.totalCustomersServed + (room.servedCustomers ?? 0),
        totalFireIce: prev.stats.totalFireIce + (room.fireIceCount ?? 0),
        totalMochiServed: prev.stats.totalMochiServed + (room.mochiServed ?? 0),
        maxCombo: Math.max(prev.stats.maxCombo, room.bestStreak ?? 0),
      },
    }));
    this.checkMilestones();
  }

  public checkMilestones(): void {
    const save = this.getSave();
    const newlyUnlocked: typeof MILESTONES = [];
    for (const ms of MILESTONES) {
      if (save.milestonesClaimed.includes(ms.id)) continue;
      if (save.stats[ms.statKey] >= ms.target) {
        newlyUnlocked.push(ms);
      }
    }
    if (newlyUnlocked.length === 0) return;

    const rewardSum = newlyUnlocked.reduce((sum, m) => sum + m.reward, 0);
    const ids = newlyUnlocked.map((m) => m.id);
    this.newMilestonesThisShift.push(...ids);

    this.updateSave((prev) => ({
      ...prev,
      coins: prev.coins + rewardSum,
      milestonesClaimed: [...prev.milestonesClaimed, ...ids],
    }));

    this.audio.milestoneChime();
    for (const ms of newlyUnlocked) {
      this.onMilestoneToast({
        id: this.nextId('toast'),
        milestoneId: ms.id,
        title: ms.title,
        reward: ms.reward,
      });
    }
  }

  private spawnParticle(cfg: Omit<Particle, 'active' | 'life' | 'rotation'> & { vRot?: number }): void {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = cfg.x;
    slot.y = cfg.y;
    slot.vx = cfg.vx;
    slot.vy = cfg.vy;
    slot.size = cfg.size;
    slot.life = cfg.maxLife;
    slot.maxLife = cfg.maxLife;
    slot.color = cfg.color;
    slot.shape = cfg.shape;
    slot.rotation = Math.random() * Math.PI * 2;
    slot.vRot = cfg.vRot ?? 0;
  }

  private burstCelebration(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 55 + Math.random() * 115;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 40,
        size: 5 + Math.random() * 4,
        maxLife: 0.75 + Math.random() * 0.4,
        color: i % 3 === 0 ? '#FFFDF2' : i % 3 === 1 ? color : '#F4C44E',
        shape: i % 4 === 0 ? 'heart' : 'star',
        vRot: (Math.random() - 0.5) * 5,
      });
    }
  }

  private burstFlames(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 34,
        y,
        vx: (Math.random() - 0.5) * 50,
        vy: -55 - Math.random() * 65,
        size: 6 + Math.random() * 5,
        maxLife: 0.55 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#EC4C3B' : '#F4C44E',
        shape: 'flame',
        vRot: (Math.random() - 0.5) * 2,
      });
    }
  }

  private spawnPopup(x: number, y: number, text: string, color: string, subText?: string): void {
    const slot = this.popups.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = Math.max(70, Math.min(this.canvasW - 70, x));
    slot.y = y;
    slot.vy = -34;
    slot.text = text;
    slot.subText = subText;
    slot.color = color;
    slot.life = 1.4;
    slot.maxLife = 1.4;
    slot.scale = 1;
  }

  private syncMeterDOM(): void {
    // 60 FPS direct DOM updates — zero React re-renders!
    const { pourFillEl, pourMarkerEl, pourLabelEl, boilCircleEl, boilLabelEl, basketCircleEls, basketLabelEls } =
      this.meterRefs;

    if (pourFillEl) {
      pourFillEl.style.height = `${Math.round(this.boba.pourLevel * 100)}%`;
      const inZone =
        this.boba.pourLevel >= this.boba.sweetSpotMin &&
        this.boba.pourLevel <= this.boba.sweetSpotMax;
      pourFillEl.style.backgroundColor = inZone ? '#75BC88' : this.boba.tea ? getTea(this.boba.tea).color : '#D99B52';
    }
    if (pourMarkerEl) {
      pourMarkerEl.style.bottom = `${Math.round(this.boba.pourLevel * 100)}%`;
    }
    if (pourLabelEl) {
      const inZone =
        this.boba.pourLevel >= this.boba.sweetSpotMin &&
        this.boba.pourLevel <= this.boba.sweetSpotMax;
      pourLabelEl.textContent =
        this.boba.step === 'empty'
          ? 'Cup'
          : this.boba.step === 'ready'
          ? 'Ready!'
          : inZone
          ? 'RELEASE!'
          : `${Math.round(this.boba.pourLevel * 100)}%`;
    }

    const save = this.getSave();
    const antiBurnSec = save.upgrades.antiBurn * 4.5;

    if (boilCircleEl) {
      const offset = RING_CIRC * (1 - this.buldak.boilProgress);
      boilCircleEl.style.strokeDashoffset = String(offset);
      const boilGrace = 8.5 + antiBurnSec;
      const boilAboutToBurn =
        this.buldak.step === 'boiling' &&
        this.buldak.isAlDente &&
        boilGrace - this.buldak.burnTimer <= 3.0;
      boilCircleEl.style.stroke =
        this.buldak.step === 'burnt'
          ? '#6B4239'
          : boilAboutToBurn
          ? '#EC4C3B'
          : this.buldak.isAlDente
          ? '#75BC88'
          : '#F4C44E';
    }
    if (boilLabelEl) {
      boilLabelEl.textContent =
        this.buldak.step === 'empty'
          ? 'BOIL'
          : this.buldak.step === 'boiling'
          ? this.buldak.isAlDente
            ? 'DRAIN!'
            : `${Math.round(this.buldak.boilProgress * 100)}%`
          : this.buldak.step === 'burnt'
          ? 'BURNT'
          : 'DONE';
    }

    const fryGrace = 10.5 + antiBurnSec;
    for (let i = 0; i < 2; i++) {
      const b = this.baskets[i];
      const circ = basketCircleEls[i];
      const lbl = basketLabelEls[i];
      if (circ) {
        const offset = RING_CIRC * (1 - b.progress);
        circ.style.strokeDashoffset = String(offset);
        const fryAboutToBurn = b.ready && !b.burnt && fryGrace - b.burnTimer <= 3.0;
        circ.style.stroke = b.burnt
          ? '#6B4239'
          : fryAboutToBurn
          ? '#EC4C3B'
          : b.ready
          ? '#75BC88'
          : '#F4C44E';
      }
      if (lbl) {
        lbl.textContent = b.burnt
          ? 'CLEAR'
          : b.ready
          ? 'COLLECT'
          : b.snack
          ? `${Math.round(b.progress * 100)}%`
          : 'OPEN';
      }
    }
  }

  private renderCanvasFrame(): void {
    if (!this.ctx) return;
    const save = this.getSave();
    const isEndlessCozy =
      this.mode === 'endless' && DIFFICULTIES[this.getEffectiveDifficulty()].noEndlessDecay;
    this.hitBoxes = renderCafeScene(this.ctx, this.canvasW, this.canvasH, {
      time: this.elapsedRealTime,
      nightMode: save.nightMode,
      backdrop: save.equippedBackdrop,
      mochiOutfit: save.equippedOutfit,
      customers: this.customers,
      isEndlessCozy,
      happyHourActive: this.happyHourActive,
      hoveredCustomerId: this.hoveredCustomerId,
      particles: this.particles,
      popups: this.popups,
    });
  }

  public getSnapshot(): EngineSnapshot {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      mode: this.mode,
      day: this.day,
      difficulty: this.getEffectiveDifficulty(),
      shiftTimeLeft: this.shiftTimeLeft,
      shiftElapsed: this.shiftElapsed,
      shiftDuration: this.shiftDuration,
      happyHourActive: this.happyHourActive,
      happyHourLeft: this.happyHourLeft,
      coinsEarned: this.coinsEarned,
      tipsEarned: this.tipsEarned,
      score: this.score,
      streak: this.streak,
      bestStreak: this.bestStreak,
      servedCustomers: this.servedCustomers,
      missedCustomers: this.missedCustomers,
      fireIceCount: this.fireIceCount,
      sweetSpots: this.sweetSpots,
      mochiServed: this.mochiServed,
      customers: this.customers.map((c) => ({ ...c, orders: c.orders.map((o) => ({ ...o })) })),
      tray: this.tray.map((t) => ({ ...t })),
      boba: { ...this.boba },
      buldak: { ...this.buldak },
      baskets: this.baskets.map((b) => ({ ...b })),
      lastWrongTrayId: this.lastWrongTrayId,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      bannerTimer: this.bannerTimer,
    };
  }

  private emitSnapshot(): void {
    this.onSnapshot(this.getSnapshot());
  }
}
