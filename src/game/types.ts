export type DifficultyId = 'cozy' | 'normal' | 'spicy';

export type SinkerId = 'tapioca' | 'pudding' | 'nata' | 'cheese_foam';
export type TeaId = 'okinawa' | 'wintermelon' | 'taro' | 'matcha' | 'strawberry';
export type SauceId = 'original' | 'carbonara' | 'nuclear';
export type ToppingId = 'none' | 'cheese' | 'egg' | 'seaweed';
export type SnackId = 'popcorn' | 'classic_fries' | 'fries' | 'takoyaki';

export type BackdropId = 'honey' | 'sakura' | 'fairy';
export type OutfitId = 'sunny' | 'strawberry' | 'chef';

export type UpgradeId =
  | 'teaSpeed'
  | 'potSpeed'
  | 'antiBurn'
  | 'autoSealer'
  | 'extraBasket'
  | 'tipJar';

export type StickerSetId = 'boba_club' | 'spicy_crew' | 'cozy_friends';

export type MilestoneId =
  | 'first_sip'
  | 'boba_barista'
  | 'spice_curious'
  | 'buldak_boss'
  | 'fire_ice'
  | 'duo_legend'
  | 'mochis_pal'
  | 'bestie_forever'
  | 'sweet_spot_pro'
  | 'capsule_collector';

export type GameMode = 'campaign' | 'endless';
export type ActiveView = 'title' | 'playing';
export type ModalId =
  | null
  | 'day_select'
  | 'shop'
  | 'gacha'
  | 'recipes'
  | 'milestones'
  | 'coop'
  | 'pause'
  | 'summary';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  tagline: string;
  patienceMult: number;
  spawnIntervalMult: number;
  tipMult: number;
  noEndlessDecay: boolean;
}

export interface BobaRecipe {
  kind: 'boba';
  tea: TeaId;
  sinker: SinkerId;
  ice: boolean;
}

export interface BuldakRecipe {
  kind: 'buldak';
  sauce: SauceId;
  topping: ToppingId;
}

export interface SnackRecipe {
  kind: 'snack';
  snack: SnackId;
}

export type OrderRecipe = BobaRecipe | BuldakRecipe | SnackRecipe;

export interface OrderSlot {
  id: string;
  recipe: OrderRecipe;
  served: boolean;
  servedAt?: number;
}

export interface TrayItem {
  id: string;
  recipe: OrderRecipe;
  qualityBonus: boolean; // sweetSpot for boba, alDente for buldak, golden for snack
  createdAt: number;
  madeByName?: string;
}

export type CustomerGender = 'girl' | 'boy' | 'vip';
export type CharacterId = 'mina' | 'sora' | 'yuna' | 'mimi' | 'kenji' | 'leo' | 'haru' | 'mochi';

export interface Customer {
  id: string;
  slotIndex: number;
  characterId: CharacterId;
  name: string;
  gender: CustomerGender;
  outfitShade: string;
  outfitShadeDark: string;
  hairColor: string;
  orders: OrderSlot[];
  patience: number;
  maxPatience: number;
  spawnTime: number;
  entering: number; // 0..1 animation
  leaving: 'none' | 'happy' | 'sigh';
  leaveTimer: number;
  blinkTimer: number;
  isBlinking: boolean;
  spicyTimer: number; // >0 shows "> <" + blush + sweat
  happyTimer: number;
  noteText: string | null;
  noteTimer: number;
  lastServedKind: 'boba' | 'buldak' | 'snack' | null;
  lastServedAt: number | null;
  fireIceAwarded: boolean;
}

export type BobaStep = 'empty' | 'cup' | 'pouring' | 'swirl' | 'ready';

export interface BobaStationState {
  step: BobaStep;
  sinker: SinkerId | null;
  ice: boolean;
  tea: TeaId | null;
  pourLevel: number; // 0..1
  pourHolding: boolean;
  sweetSpotMin: number;
  sweetSpotMax: number;
  sweetSpotHit: boolean;
  swirlProgress: number; // 0..1
  swirlClicks: number;
}

export type BuldakStep = 'empty' | 'boiling' | 'drained' | 'sauced' | 'swirled' | 'burnt';

export interface BuldakStationState {
  step: BuldakStep;
  boilProgress: number; // 0..1
  alDenteMin: number;
  alDenteMax: number;
  isAlDente: boolean;
  hitAlDente: boolean;
  burnTimer: number;
  sauce: SauceId | null;
  swirlProgress: number; // 0..1
  topping: ToppingId;
}

export interface FryerBasketState {
  id: number;
  snack: SnackId | null;
  progress: number; // 0..1
  ready: boolean;
  burnt: boolean;
  burnTimer: number;
}

export interface LifetimeStats {
  totalDrinks: number;
  totalBuldak: number;
  totalNuclear: number;
  totalSnacks: number;
  totalFireIce: number;
  totalMochiServed: number;
  totalSweetSpots: number;
  totalGachaPulls: number;
  totalCustomersServed: number;
  maxCombo: number;
}

export interface SaveData {
  version: number;
  coins: number;
  difficulty: DifficultyId;
  nightMode: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  dayStars: Record<number, number>;
  highestUnlockedDay: number;
  endlessHighScore: number;
  endlessBestStreak: number;
  endlessTotalServed: number;
  upgrades: Record<UpgradeId, number>;
  ownedBackdrops: BackdropId[];
  equippedBackdrop: BackdropId;
  ownedOutfits: OutfitId[];
  equippedOutfit: OutfitId;
  stickers: Record<string, number>; // stickerId -> count owned
  milestonesClaimed: MilestoneId[];
  stats: LifetimeStats;
}

export interface MilestoneToast {
  id: string;
  milestoneId: MilestoneId;
  title: string;
  reward: number;
}

export interface ShiftSummary {
  mode: GameMode;
  day: number;
  difficulty: DifficultyId;
  starsEarned: number; // 1..3 for campaign, 0 for endless
  previousStars: number;
  coinsEarned: number;
  tipsEarned: number;
  score: number;
  isNewHighScore: boolean;
  servedCustomers: number;
  missedCustomers: number;
  fireIceCount: number;
  sweetSpots: number;
  bestStreak: number;
  mochiServed: number;
  newlyUnlockedDay: number | null;
  newMilestones: MilestoneId[];
}

export interface EngineSnapshot {
  isPlaying: boolean;
  isPaused: boolean;
  mode: GameMode;
  day: number;
  difficulty: DifficultyId;
  shiftTimeLeft: number; // Campaign countdown (s)
  shiftElapsed: number;
  shiftDuration: number;
  happyHourActive: boolean;
  happyHourLeft: number;
  coinsEarned: number;
  tipsEarned: number;
  score: number;
  streak: number;
  bestStreak: number;
  servedCustomers: number;
  missedCustomers: number;
  fireIceCount: number;
  sweetSpots: number;
  mochiServed: number;
  customers: Customer[];
  tray: TrayItem[];
  boba: BobaStationState;
  buldak: BuldakStationState;
  baskets: FryerBasketState[];
  lastWrongTrayId: string | null;
  bannerText: string | null;
  bannerSub: string | null;
  bannerTimer: number;
}

export interface CafeSyncAdapter {
  readonly mode: 'local' | 'cloud';
  loadSave(): Promise<SaveData | null>;
  persistSave(data: SaveData): Promise<void>;
  onShiftEvent?(event: { type: string; payload: unknown; timestamp: number }): void;
}
