import type {
  BackdropId,
  CharacterId,
  DifficultyConfig,
  DifficultyId,
  MilestoneId,
  OutfitId,
  SauceId,
  SinkerId,
  SnackId,
  StickerSetId,
  TeaId,
  ToppingId,
  UpgradeId,
} from './types';

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    tagline: '1.60× patience · 1.25× calmer · zero decay in Endless',
    patienceMult: 1.6,
    spawnIntervalMult: 1.25,
    tipMult: 1.0,
    noEndlessDecay: true,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    tagline: '1.25× patience · 1.05× spawns · 1.1× tips',
    patienceMult: 1.25,
    spawnIntervalMult: 1.05,
    tipMult: 1.1,
    noEndlessDecay: false,
  },
  spicy: {
    id: 'spicy',
    label: 'Spicy Rush',
    tagline: '0.85× patience · brisk rush · 1.25× tips',
    patienceMult: 0.85,
    spawnIntervalMult: 0.82,
    tipMult: 1.25,
    noEndlessDecay: false,
  },
};

export interface SinkerDef {
  id: SinkerId;
  name: string;
  short: string;
  unlockDay: number;
  price: number;
  color: string;
  highlight: string;
}

export const SINKERS: SinkerDef[] = [
  { id: 'tapioca', name: 'Tapioca Pearls', short: 'Pearls', unlockDay: 1, price: 4, color: '#3E2723', highlight: '#7B5B4A' },
  { id: 'pudding', name: 'Egg Pudding', short: 'Pudding', unlockDay: 2, price: 6, color: '#F5C95D', highlight: '#FFE599' },
  { id: 'nata', name: 'Nata Jelly', short: 'Nata', unlockDay: 6, price: 7, color: '#E8F7EE', highlight: '#FFFFFF' },
  { id: 'cheese_foam', name: 'Cheese Foam', short: 'Cheese', unlockDay: 9, price: 9, color: '#FFF4D4', highlight: '#FFFFFF' },
];

export interface TeaDef {
  id: TeaId;
  name: string;
  short: string;
  unlockDay: number;
  price: number;
  color: string;
  stripeColor: string;
  cupTop: string;
}

export const TEAS: TeaDef[] = [
  { id: 'okinawa', name: 'Okinawa Sugar', short: 'Okinawa', unlockDay: 1, price: 14, color: '#D99B52', stripeColor: '#6E3B1D', cupTop: '#F0CFA0' },
  { id: 'wintermelon', name: 'Wintermelon', short: 'Winter', unlockDay: 1, price: 14, color: '#E8B878', stripeColor: '#8B562B', cupTop: '#F9E1BE' },
  { id: 'taro', name: 'Taro Velvet', short: 'Taro', unlockDay: 3, price: 18, color: '#BFA0DC', stripeColor: '#7A54A1', cupTop: '#E4D4F2' },
  { id: 'matcha', name: 'Uji Matcha', short: 'Matcha', unlockDay: 6, price: 20, color: '#75BC88', stripeColor: '#3E7A4E', cupTop: '#BEE4C8' },
  { id: 'strawberry', name: 'Strawberry Milk', short: 'Berry', unlockDay: 9, price: 22, color: '#F4A3BC', stripeColor: '#D65A83', cupTop: '#FFD6E3' },
];

export interface SauceDef {
  id: SauceId;
  name: string;
  short: string;
  unlockDay: number;
  price: number;
  color: string;
  spiceLevel: 1 | 2 | 3;
}

export const SAUCES: SauceDef[] = [
  { id: 'original', name: '1x Original', short: '1x Orig', unlockDay: 1, price: 18, color: '#D64133', spiceLevel: 1 },
  { id: 'carbonara', name: 'Carbonara Pink', short: 'Carbo', unlockDay: 5, price: 22, color: '#F08E80', spiceLevel: 2 },
  { id: 'nuclear', name: '2x Nuclear', short: '2x Nuke', unlockDay: 7, price: 26, color: '#B71C1C', spiceLevel: 3 },
];

export interface ToppingDef {
  id: ToppingId;
  name: string;
  short: string;
  unlockDay: number;
  price: number;
  color: string;
}

export const TOPPINGS: ToppingDef[] = [
  { id: 'none', name: 'Classic Plain', short: 'Plain', unlockDay: 1, price: 0, color: '#E0C090' },
  { id: 'cheese', name: 'Melted Cheese', short: 'Cheese', unlockDay: 3, price: 6, color: '#F7CE5B' },
  { id: 'egg', name: 'Soft-Boiled Egg', short: 'Egg', unlockDay: 5, price: 7, color: '#FFFDF2' },
  { id: 'seaweed', name: 'Seaweed & Sesame', short: 'Nori', unlockDay: 7, price: 8, color: '#3E5A44' },
];

export interface SnackDef {
  id: SnackId;
  name: string;
  short: string;
  unlockDay: number;
  price: number;
  cookSeconds: number;
  color: string;
}

export const SNACKS: SnackDef[] = [
  { id: 'popcorn', name: 'Popcorn Chicken', short: 'Popcorn', unlockDay: 4, price: 16, cookSeconds: 5.2, color: '#DF9B47' },
  { id: 'classic_fries', name: 'Crispy Fries', short: 'Fries', unlockDay: 6, price: 15, cookSeconds: 5.0, color: '#F6CE55' },
  { id: 'fries', name: 'Cheese Fries', short: 'Chz Fries', unlockDay: 8, price: 18, cookSeconds: 5.8, color: '#F4C44E' },
  { id: 'takoyaki', name: 'Takoyaki', short: 'Tako', unlockDay: 10, price: 22, cookSeconds: 6.4, color: '#C87B42' },
];

export interface DayDef {
  day: number;
  title: string;
  durationSec: number;
  basePatienceSec: number;
  spawnIntervalSec: number;
  maxConcurrent: number;
  multiItemChance: number;
  starGoals: [number, number, number]; // score/coin goals for 1, 2, 3 stars
  happyHour: boolean;
  unlocks: string[];
}

export const CAMPAIGN_DAYS: DayDef[] = Array.from({ length: 15 }, (_, idx) => {
  const day = idx + 1;
  // Base patience smoothly tapers 105s -> 68s across Days 1-15
  const basePatienceSec = Math.round(105 - (idx / 14) * 37);
  const spawnIntervalSec = Number((9.8 - idx * 0.25).toFixed(2));
  const durationSec = Math.min(130, 88 + idx * 3);
  const maxConcurrent = day <= 2 ? 2 : day <= 5 ? 3 : 4;
  const multiItemChance = Math.min(0.75, 0.2 + idx * 0.042);

  const g1 = 60 + idx * 24;
  const g2 = Math.round(g1 * 1.55);
  const g3 = Math.round(g1 * 2.15);

  const unlocks: string[] = [];
  if (day === 1) unlocks.push('Okinawa Sugar', 'Wintermelon', 'Tapioca Pearls', '1x Original Buldak');
  if (day === 2) unlocks.push('Egg Pudding');
  if (day === 3) unlocks.push('Taro Velvet', 'Melted Cheese', 'Happy Hour');
  if (day === 4) unlocks.push('Popcorn Chicken');
  if (day === 5) unlocks.push('Carbonara Pink', 'Soft-Boiled Egg');
  if (day === 6) unlocks.push('Uji Matcha', 'Nata Jelly', 'Crispy Fries');
  if (day === 7) unlocks.push('2x Nuclear Buldak', 'Seaweed & Sesame');
  if (day === 8) unlocks.push('Cheese Fries');
  if (day === 9) unlocks.push('Strawberry Milk', 'Cheese Foam');
  if (day === 10) unlocks.push('Takoyaki');

  const titles = [
    'Morning Opening',
    'Sweet Pudding Day',
    'Taro & Happy Hour',
    'Golden Fryer Debut',
    'Pink Carbonara Rush',
    'Matcha Garden Afternoon',
    'Nuclear Spice Challenge',
    'Cheesy Snack Parade',
    'Berry & Foam Special',
    'Takoyaki Festival',
    'Honey Gold Weekend',
    'Cozy Corner Crowd',
    'Fire & Ice Symphony',
    'VIP Shiba Gala',
    'Grand Cafe Finale',
  ];

  return {
    day,
    title: titles[idx],
    durationSec,
    basePatienceSec,
    spawnIntervalSec,
    maxConcurrent,
    multiItemChance,
    starGoals: [g1, g2, g3],
    happyHour: day >= 3,
    unlocks,
  };
});

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  effectLabel: (lv: number) => string;
}

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'teaSpeed',
    name: 'Tea Brewer Speed',
    description: 'Faster hold-to-pour stream and gentler sweet-spot target.',
    maxLevel: 3,
    costs: [55, 110, 190],
    effectLabel: (lv) => (lv === 0 ? 'Standard pour' : `+${lv * 22}% speed`),
  },
  {
    id: 'potSpeed',
    name: 'Buldak Pot Speed',
    description: 'Heats broth faster so ramen reaches Al Dente sooner.',
    maxLevel: 3,
    costs: [60, 120, 200],
    effectLabel: (lv) => (lv === 0 ? 'Standard boil' : `+${lv * 22}% heat`),
  },
  {
    id: 'antiBurn',
    name: 'Anti-Burn Shield',
    description: 'Expands the safe Al Dente and golden fryer grace window.',
    maxLevel: 3,
    costs: [65, 130, 210],
    effectLabel: (lv) => (lv === 0 ? 'Normal grace' : `+${lv * 4.5}s safe window`),
  },
  {
    id: 'autoSealer',
    name: 'Auto-Sealer',
    description: 'Lv1 speeds swirling. Lv2 auto-seals cups poured in the sweet spot!',
    maxLevel: 2,
    costs: [85, 175],
    effectLabel: (lv) =>
      lv === 0 ? 'Manual swirl & seal' : lv === 1 ? 'Fast 2-tap swirl' : 'Auto-seals sweet spot',
  },
  {
    id: 'extraBasket',
    name: 'Extra Fryer Basket',
    description: 'Unlocks a second golden fryer basket side-by-side.',
    maxLevel: 1,
    costs: [130],
    effectLabel: (lv) => (lv === 0 ? '1 basket' : '2 baskets active'),
  },
  {
    id: 'tipJar',
    name: 'Tip Jar Multiplier',
    description: 'Boosts every customer tip by +12% per level.',
    maxLevel: 5,
    costs: [50, 95, 150, 220, 310],
    effectLabel: (lv) => (lv === 0 ? 'Base tips' : `+${lv * 12}% tips`),
  },
];

export interface BackdropDef {
  id: BackdropId;
  name: string;
  description: string;
  cost: number;
  swatch: string;
}

export const BACKDROPS: BackdropDef[] = [
  { id: 'honey', name: 'Honey Cafe', description: 'Sunlit buttercream walls & warm wood shelves.', cost: 0, swatch: '#FFF8DC' },
  { id: 'sakura', name: 'Cherry Blossom', description: 'Soft blush window with drifting sakura petals.', cost: 120, swatch: '#FADAE2' },
  { id: 'fairy', name: 'Fairy Lights', description: 'Strands of warm twinkling bulbs & cozy glow.', cost: 160, swatch: '#F6E0A8' },
];

export interface OutfitDef {
  id: OutfitId;
  name: string;
  description: string;
  cost: number;
  swatch: string;
}

export const OUTFITS: OutfitDef[] = [
  { id: 'sunny', name: 'Sunny Honey', description: 'Cozy buttercup hoodie (#F6C84C).', cost: 0, swatch: '#F6C84C' },
  { id: 'strawberry', name: 'Strawberry Pink', description: 'Sweet berry hoodie (#F4A3BC).', cost: 90, swatch: '#F4A3BC' },
  { id: 'chef', name: 'Chef Hat', description: 'White chef jacket, red scarf & mini toque.', cost: 140, swatch: '#FFFDF2' },
];

export interface StickerSetDef {
  id: StickerSetId;
  name: string;
  color: string;
  bonusLabel: string;
}

export const STICKER_SETS: StickerSetDef[] = [
  { id: 'boba_club', name: 'Boba Club', color: '#D99B52', bonusLabel: '+8% tips' },
  { id: 'spicy_crew', name: 'Spicy Crew', color: '#EC4C3B', bonusLabel: '+8% tips' },
  { id: 'cozy_friends', name: 'Cozy Friends', color: '#75BC88', bonusLabel: '+8% tips' },
];

export interface StickerDef {
  id: string;
  setId: StickerSetId;
  name: string;
  rarity: 'common' | 'rare' | 'star';
  color: string;
  symbol: string;
}

export const STICKERS: StickerDef[] = [
  // Boba Club (4)
  { id: 'st_okinawa', setId: 'boba_club', name: 'Brown Sugar Buddy', rarity: 'common', color: '#D99B52', symbol: '🧋' },
  { id: 'st_taro', setId: 'boba_club', name: 'Taro Cloud', rarity: 'common', color: '#BFA0DC', symbol: '💜' },
  { id: 'st_matcha', setId: 'boba_club', name: 'Matcha Whisk', rarity: 'rare', color: '#75BC88', symbol: '🍵' },
  { id: 'st_pearl_crown', setId: 'boba_club', name: 'Golden Pearl', rarity: 'star', color: '#F4C44E', symbol: '👑' },
  // Spicy Crew (4)
  { id: 'st_orig_bowl', setId: 'spicy_crew', name: 'Steamy Bowl', rarity: 'common', color: '#EC4C3B', symbol: '🍜' },
  { id: 'st_carbo', setId: 'spicy_crew', name: 'Carbonara Heart', rarity: 'common', color: '#F08E80', symbol: '💗' },
  { id: 'st_nuclear', setId: 'spicy_crew', name: '2x Flame Star', rarity: 'rare', color: '#B71C1C', symbol: '🔥' },
  { id: 'st_fire_ice', setId: 'spicy_crew', name: 'Fire & Ice Duo', rarity: 'star', color: '#5DA9E9', symbol: '❄️' },
  // Cozy Friends (4)
  { id: 'st_mochi_nap', setId: 'cozy_friends', name: 'Sleepy Mochi', rarity: 'common', color: '#F6C84C', symbol: '🐶' },
  { id: 'st_mochi_chef', setId: 'cozy_friends', name: 'Chef Mochi', rarity: 'rare', color: '#E07A5F', symbol: '👨‍🍳' },
  { id: 'st_sakura_breeze', setId: 'cozy_friends', name: 'Sakura Petal', rarity: 'common', color: '#F4A3BC', symbol: '🌸' },
  { id: 'st_caitlin_cup', setId: 'cozy_friends', name: "Madam's Mug", rarity: 'star', color: '#F4C44E', symbol: '💛' },
];

export const GACHA_COST = 50;
export const GACHA_DUP_REFUND = 20;

export interface MilestoneDef {
  id: MilestoneId;
  title: string;
  description: string;
  reward: number;
  target: number;
  statKey:
    | 'totalDrinks'
    | 'totalBuldak'
    | 'totalNuclear'
    | 'totalFireIce'
    | 'totalMochiServed'
    | 'totalSweetSpots'
    | 'totalGachaPulls'
    | 'maxCombo';
}

export const MILESTONES: MilestoneDef[] = [
  { id: 'first_sip', title: 'First Sip', description: 'Serve your very first milktea.', reward: 20, target: 1, statKey: 'totalDrinks' },
  { id: 'boba_barista', title: 'Boba Barista', description: 'Serve 20 milktea cups.', reward: 60, target: 20, statKey: 'totalDrinks' },
  { id: 'spice_curious', title: 'Spice Curious', description: 'Serve 5 Buldak noodle bowls.', reward: 30, target: 5, statKey: 'totalBuldak' },
  { id: 'buldak_boss', title: 'Buldak Boss', description: 'Serve 8 bowls of 2x Nuclear Buldak.', reward: 80, target: 8, statKey: 'totalNuclear' },
  { id: 'fire_ice', title: 'Fire & Ice!', description: 'Trigger your first Fire & Ice combo.', reward: 40, target: 1, statKey: 'totalFireIce' },
  { id: 'duo_legend', title: 'Duo Legend', description: 'Trigger 10 Fire & Ice combos.', reward: 100, target: 10, statKey: 'totalFireIce' },
  { id: 'mochis_pal', title: "Mochi's Pal", description: 'Serve Mochi VIP 3 times.', reward: 50, target: 3, statKey: 'totalMochiServed' },
  { id: 'bestie_forever', title: 'Bestie Forever', description: 'Serve Mochi VIP 10 times.', reward: 120, target: 10, statKey: 'totalMochiServed' },
  { id: 'sweet_spot_pro', title: 'Sweet Spot Pro', description: 'Hit 12 perfect tea pours.', reward: 70, target: 12, statKey: 'totalSweetSpots' },
  { id: 'capsule_collector', title: 'Capsule Collector', description: 'Crank the cozy gacha 5 times.', reward: 65, target: 5, statKey: 'totalGachaPulls' },
];

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  gender: 'girl' | 'boy' | 'vip';
  hairColor: string;
  outfitShade: string;
  outfitShadeDark: string;
}

export const YELLOW_SHADES: Array<{ main: string; dark: string }> = [
  { main: '#F6C84C', dark: '#D6A227' }, // Buttercup
  { main: '#FFF099', dark: '#E2C95A' }, // Lemon pastel
  { main: '#E6AE35', dark: '#B9831B' }, // Honey-gold
];

export const REGULAR_CHARACTERS: CharacterProfile[] = [
  // Girls (3) + Mimi the Ribbon Kitten
  { id: 'mina', name: 'Mina', gender: 'girl', hairColor: '#5B3A2E', outfitShade: '#F6C84C', outfitShadeDark: '#D6A227' },
  { id: 'sora', name: 'Sora', gender: 'girl', hairColor: '#4A312C', outfitShade: '#FFF099', outfitShadeDark: '#E2C95A' },
  { id: 'yuna', name: 'Yuna', gender: 'girl', hairColor: '#6D4334', outfitShade: '#E6AE35', outfitShadeDark: '#B9831B' },
  { id: 'mimi', name: 'Mimi', gender: 'girl', hairColor: '#FFE680', outfitShade: '#F6C84C', outfitShadeDark: '#F4B41A' },
  // Boys (3)
  { id: 'kenji', name: 'Kenji', gender: 'boy', hairColor: '#452C22', outfitShade: '#F6C84C', outfitShadeDark: '#D6A227' },
  { id: 'leo', name: 'Leo', gender: 'boy', hairColor: '#6E4934', outfitShade: '#FFF099', outfitShadeDark: '#E2C95A' },
  { id: 'haru', name: 'Haru', gender: 'boy', hairColor: '#3E2B24', outfitShade: '#E6AE35', outfitShadeDark: '#B9831B' },
];

export const MOCHI_PROFILE: CharacterProfile = {
  id: 'mochi',
  name: 'Mochi',
  gender: 'vip',
  hairColor: '#E5A85C',
  outfitShade: '#F6C84C',
  outfitShadeDark: '#D6A227',
};

export const MOCHI_NOTES: string[] = [
  'Thank you, Madam Caitlin! Best boba ever! 💛',
  'Madam Caitlin, your noodles make my tail wag!',
  'Saving extra naps & double tips for Madam Caitlin!',
  'Warm hug & shiny pearls for you, Madam Caitlin 💛',
  'This cafe smells like sunshine, Madam Caitlin!',
  'Nobody swirls tiger stripes like Madam Caitlin!',
  'Spicy bowl + sweet sip = pure happiness! 💛',
];

export const getSinker = (id: SinkerId) => SINKERS.find((s) => s.id === id) ?? SINKERS[0];
export const getTea = (id: TeaId) => TEAS.find((t) => t.id === id) ?? TEAS[0];
export const getSauce = (id: SauceId) => SAUCES.find((s) => s.id === id) ?? SAUCES[0];
export const getTopping = (id: ToppingId) => TOPPINGS.find((t) => t.id === id) ?? TOPPINGS[0];
export const getSnack = (id: SnackId) => SNACKS.find((s) => s.id === id) ?? SNACKS[0];
export const getDayDef = (day: number) =>
  CAMPAIGN_DAYS[Math.max(0, Math.min(CAMPAIGN_DAYS.length - 1, day - 1))];

export function getUnlocked<T extends { unlockDay: number }>(list: T[], day: number, isEndless: boolean): T[] {
  if (isEndless) return list;
  return list.filter((item) => item.unlockDay <= day);
}

export function getCompletedStickerSets(stickers: Record<string, number>): StickerSetId[] {
  return STICKER_SETS.filter((set) => {
    const members = STICKERS.filter((s) => s.setId === set.id);
    return members.every((m) => (stickers[m.id] ?? 0) > 0);
  }).map((s) => s.id);
}

export function getTotalTipMultiplier(
  difficulty: DifficultyId,
  tipJarLv: number,
  stickers: Record<string, number>
): number {
  const diffMult = DIFFICULTIES[difficulty].tipMult;
  const jarMult = 1 + tipJarLv * 0.12;
  const setBonus = 1 + getCompletedStickerSets(stickers).length * 0.08;
  return diffMult * jarMult * setBonus;
}
