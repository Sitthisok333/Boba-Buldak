import {
  MOCHI_NOTES,
  getSauce,
  getSinker,
  getSnack,
  getTea,
  getTopping,
  getTotalTipMultiplier,
} from './catalog';
import { stripCustomersForFirestore, stripTrayForFirestore } from './coopService';
import type { CoopLastEvent, CoopRoomDoc } from './coopTypes';
import type { OrderRecipe, SaveData, TrayItem } from './types';

export function recipesMatchExact(a: OrderRecipe, b: OrderRecipe): boolean {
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

/**
 * Pure transactional state updater for serving a customer in Online Co-op.
 * Computes live shared coins, tips, VIP 2x bonus, and Cross-Player Fire & Ice (+50%, or 2x in Happy Hour!).
 */
export function buildCoopServeUpdate(
  room: CoopRoomDoc,
  customerId: string,
  item: TrayItem,
  playerName: string,
  save: SaveData
): Record<string, unknown> | null {
  const trayIndex = (room.tray ?? []).findIndex((t) => t.id === item.id);
  if (trayIndex === -1) return null;

  const custIndex = (room.customers ?? []).findIndex(
    (c) => c.id === customerId && c.leaving === 'none'
  );
  if (custIndex === -1) return null;

  const customers = stripCustomersForFirestore(room.customers);
  const customer = customers[custIndex];
  const slot = customer.orders.find((o) => !o.served && recipesMatchExact(o.recipe, item.recipe));
  if (!slot) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  slot.served = true;
  slot.servedAt = nowSec;

  const nextTray = stripTrayForFirestore(room.tray.filter((t) => t.id !== item.id));
  const tipMult = getTotalTipMultiplier(room.difficulty, save.upgrades.tipJar, save.stickers);

  let basePrice = 14;
  if (item.recipe.kind === 'boba') {
    basePrice = getTea(item.recipe.tea).price + getSinker(item.recipe.sinker).price;
  } else if (item.recipe.kind === 'buldak') {
    basePrice = getSauce(item.recipe.sauce).price + getTopping(item.recipe.topping).price;
    customer.spicyTimer = 3.2;
  } else {
    basePrice = getSnack(item.recipe.snack).price;
  }

  const qualityBonus = item.qualityBonus ? 6 : 0;
  const isVip = customer.characterId === 'mochi';
  let tip = Math.round((4 + qualityBonus + (isVip ? 8 : 0)) * tipMult * (isVip ? 2 : 1));
  let fireIceTriggered = false;

  // Cross-player Fire & Ice detection within 15s using wall seconds!
  if (
    !customer.fireIceAwarded &&
    customer.lastServedKind &&
    customer.lastServedAt !== null &&
    Math.abs(nowSec - customer.lastServedAt) <= 15 &&
    ((customer.lastServedKind === 'boba' && item.recipe.kind === 'buldak') ||
      (customer.lastServedKind === 'buldak' && item.recipe.kind === 'boba'))
  ) {
    fireIceTriggered = true;
    customer.fireIceAwarded = true;
    const fiMult = room.happyHourActive ? 1.0 : 0.5;
    tip += Math.round((basePrice + tip) * fiMult);
  }

  customer.lastServedKind = item.recipe.kind;
  customer.lastServedAt = nowSec;
  customer.happyTimer = 1.6;

  const totalEarned = basePrice + tip;
  const allServed = customer.orders.every((o) => o.served);
  let nextStreak = room.streak ?? 0;
  let nextBestStreak = room.bestStreak ?? 0;
  let nextServed = room.servedCustomers ?? 0;
  let nextMochi = room.mochiServed ?? 0;

  if (allServed) {
    customer.leaving = 'happy';
    customer.leaveTimer = isVip ? -1.6 : 0;
    nextServed += 1;
    nextStreak += 1;
    nextBestStreak = Math.max(nextBestStreak, nextStreak);
    if (isVip) {
      nextMochi += 1;
      customer.noteText = MOCHI_NOTES[Math.floor(Math.random() * MOCHI_NOTES.length)];
      customer.noteTimer = 3.6;
    }
  } else {
    customer.patience = Math.min(customer.maxPatience, customer.patience + 16);
  }

  const event: CoopLastEvent = {
    id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind: fireIceTriggered ? 'fire_ice' : isVip ? 'vip' : 'serve',
    text: fireIceTriggered
      ? room.happyHourActive
        ? 'TEAM FIRE & ICE! 2X'
        : 'TEAM FIRE & ICE! +50%'
      : `+${totalEarned}`,
    subText: `${playerName}${isVip ? ' · 2X VIP' : ''}`,
    byName: playerName.slice(0, 24),
    slotIndex: customer.slotIndex,
  };

  return {
    customers,
    tray: nextTray,
    coinsEarned: (room.coinsEarned ?? 0) + totalEarned,
    tipsEarned: (room.tipsEarned ?? 0) + tip,
    score: (room.score ?? 0) + totalEarned + (fireIceTriggered ? 25 : 0),
    streak: nextStreak,
    bestStreak: nextBestStreak,
    servedCustomers: nextServed,
    fireIceCount: (room.fireIceCount ?? 0) + (fireIceTriggered ? 1 : 0),
    mochiServed: nextMochi,
    lastEvent: event,
  };
}
