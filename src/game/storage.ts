import type { BackdropId, CafeSyncAdapter, DifficultyId, OutfitId, SaveData, UpgradeId } from './types';

const STORAGE_KEY = 'boba_buldak_save_v1';
const CURRENT_VERSION = 1;

export function createDefaultSave(): SaveData {
  return {
    version: CURRENT_VERSION,
    coins: 40,
    difficulty: 'cozy',
    nightMode: false,
    musicMuted: false,
    sfxMuted: false,
    dayStars: {},
    highestUnlockedDay: 1,
    endlessHighScore: 0,
    endlessBestStreak: 0,
    endlessTotalServed: 0,
    upgrades: {
      teaSpeed: 0,
      potSpeed: 0,
      antiBurn: 0,
      autoSealer: 0,
      extraBasket: 0,
      tipJar: 0,
    },
    ownedBackdrops: ['honey'],
    equippedBackdrop: 'honey',
    ownedOutfits: ['sunny'],
    equippedOutfit: 'sunny',
    stickers: {},
    milestonesClaimed: [],
    stats: {
      totalDrinks: 0,
      totalBuldak: 0,
      totalNuclear: 0,
      totalSnacks: 0,
      totalFireIce: 0,
      totalMochiServed: 0,
      totalSweetSpots: 0,
      totalGachaPulls: 0,
      totalCustomersServed: 0,
      maxCombo: 0,
    },
  };
}

function isValidDifficulty(val: unknown): val is DifficultyId {
  return val === 'cozy' || val === 'normal' || val === 'spicy';
}

function isValidBackdrop(val: unknown): val is BackdropId {
  return val === 'honey' || val === 'sakura' || val === 'fairy';
}

function isValidOutfit(val: unknown): val is OutfitId {
  return val === 'sunny' || val === 'strawberry' || val === 'chef';
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Record<string, unknown>;

  const num = (v: unknown, fallback: number, min = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.floor(v)) : fallback;

  const dayStars: Record<number, number> = {};
  if (src.dayStars && typeof src.dayStars === 'object') {
    for (const [k, v] of Object.entries(src.dayStars as Record<string, unknown>)) {
      const d = Number(k);
      if (Number.isInteger(d) && d >= 1 && d <= 15 && typeof v === 'number') {
        dayStars[d] = Math.max(0, Math.min(3, Math.floor(v)));
      }
    }
  }

  const upgradeKeys: UpgradeId[] = [
    'teaSpeed',
    'potSpeed',
    'antiBurn',
    'autoSealer',
    'extraBasket',
    'tipJar',
  ];
  const upgrades = { ...base.upgrades };
  if (src.upgrades && typeof src.upgrades === 'object') {
    const su = src.upgrades as Record<string, unknown>;
    for (const key of upgradeKeys) {
      upgrades[key] = num(su[key], 0, 0);
    }
  }

  const ownedBackdrops: BackdropId[] = ['honey'];
  if (Array.isArray(src.ownedBackdrops)) {
    for (const b of src.ownedBackdrops) {
      if (isValidBackdrop(b) && !ownedBackdrops.includes(b)) ownedBackdrops.push(b);
    }
  }

  const ownedOutfits: OutfitId[] = ['sunny'];
  if (Array.isArray(src.ownedOutfits)) {
    for (const o of src.ownedOutfits) {
      if (isValidOutfit(o) && !ownedOutfits.includes(o)) ownedOutfits.push(o);
    }
  }

  const stickers: Record<string, number> = {};
  if (src.stickers && typeof src.stickers === 'object') {
    for (const [k, v] of Object.entries(src.stickers as Record<string, unknown>)) {
      if (typeof v === 'number' && v > 0) stickers[k] = Math.floor(v);
    }
  }

  const milestonesClaimed = Array.isArray(src.milestonesClaimed)
    ? (src.milestonesClaimed.filter((m) => typeof m === 'string') as SaveData['milestonesClaimed'])
    : [];

  const ss = (src.stats && typeof src.stats === 'object' ? src.stats : {}) as Record<string, unknown>;
  const equippedBackdrop = isValidBackdrop(src.equippedBackdrop) && ownedBackdrops.includes(src.equippedBackdrop)
    ? src.equippedBackdrop
    : 'honey';
  const equippedOutfit = isValidOutfit(src.equippedOutfit) && ownedOutfits.includes(src.equippedOutfit)
    ? src.equippedOutfit
    : 'sunny';

  return {
    version: CURRENT_VERSION,
    coins: num(src.coins, base.coins, 0),
    difficulty: isValidDifficulty(src.difficulty) ? src.difficulty : 'cozy',
    nightMode: typeof src.nightMode === 'boolean' ? src.nightMode : false,
    musicMuted: typeof src.musicMuted === 'boolean' ? src.musicMuted : false,
    sfxMuted: typeof src.sfxMuted === 'boolean' ? src.sfxMuted : false,
    dayStars,
    highestUnlockedDay: Math.max(1, Math.min(15, num(src.highestUnlockedDay, 1, 1))),
    endlessHighScore: num(src.endlessHighScore, 0, 0),
    endlessBestStreak: num(src.endlessBestStreak, 0, 0),
    endlessTotalServed: num(src.endlessTotalServed, 0, 0),
    upgrades,
    ownedBackdrops,
    equippedBackdrop,
    ownedOutfits,
    equippedOutfit,
    stickers,
    milestonesClaimed,
    stats: {
      totalDrinks: num(ss.totalDrinks, 0),
      totalBuldak: num(ss.totalBuldak, 0),
      totalNuclear: num(ss.totalNuclear, 0),
      totalSnacks: num(ss.totalSnacks, 0),
      totalFireIce: num(ss.totalFireIce, 0),
      totalMochiServed: num(ss.totalMochiServed, 0),
      totalSweetSpots: num(ss.totalSweetSpots, 0),
      totalGachaPulls: num(ss.totalGachaPulls, 0),
      totalCustomersServed: num(ss.totalCustomersServed, 0),
      maxCombo: num(ss.maxCombo, 0),
    },
  };
}

export function loadLocalSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function saveLocalSave(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

/**
 * Clean adapter boundary so a Firebase Firestore multiplayer room adapter
 * (Create/Join room codes + Google Sign-In) can plug in seamlessly later.
 */
export class LocalOnlySyncAdapter implements CafeSyncAdapter {
  readonly mode = 'local' as const;

  async loadSave(): Promise<SaveData | null> {
    return loadLocalSave();
  }

  async persistSave(data: SaveData): Promise<void> {
    saveLocalSave(data);
  }
}

export const defaultSyncAdapter: CafeSyncAdapter = new LocalOnlySyncAdapter();
