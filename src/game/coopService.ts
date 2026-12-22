import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { CoopLastEvent, CoopRole, CoopRoomDoc, CoopTrayItem } from './coopTypes';
import type { Customer, DifficultyId, GameMode } from './types';

const ROOMS_COL = 'coopRooms';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName ?? 'Chef').trim();
  const first = raw.split(/\s+/)[0] || 'Chef';
  return first.slice(0, 24);
}

export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCodeFormat(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

export function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

function makeEventId(): string {
  return `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function createCoopRoom(
  user: User,
  mode: GameMode,
  day: number,
  difficulty: DifficultyId
): Promise<string> {
  const hostName = sanitizeDisplayName(user);
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = generateRoomCode();
    const path = `${ROOMS_COL}/${code}`;
    const ref = doc(db, ROOMS_COL, code);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) continue;
      const room: CoopRoomDoc = {
        roomCode: code,
        hostUid: user.uid,
        hostName,
        guestUid: null,
        guestName: null,
        status: 'lobby',
        mode,
        day: Math.max(1, Math.min(15, day)),
        difficulty,
        shiftTimeLeft: mode === 'endless' ? 99999 : 90,
        happyHourActive: false,
        coinsEarned: 0,
        tipsEarned: 0,
        score: 0,
        streak: 0,
        bestStreak: 0,
        servedCustomers: 0,
        missedCustomers: 0,
        fireIceCount: 0,
        mochiServed: 0,
        customers: [],
        tray: [],
        seq: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, room);
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  throw new Error('Could not generate a unique room code. Please try again.');
}

export async function joinCoopRoom(
  user: User,
  rawCode: string
): Promise<{ roomCode: string; role: CoopRole }> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeFormat(code)) {
    throw new Error('Please enter a valid 6-character room code.');
  }
  const path = `${ROOMS_COL}/${code}`;
  const ref = doc(db, ROOMS_COL, code);
  const myName = sanitizeDisplayName(user);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error(`Room ${code} was not found. Double-check the code!`);
      }
      const data = snap.data() as CoopRoomDoc;

      if (data.status === 'finished') {
        throw new Error(`Room ${code} has already finished its shift.`);
      }
      if (data.hostUid === user.uid) {
        return { roomCode: code, role: 'host' as const };
      }
      if (data.guestUid === user.uid) {
        return { roomCode: code, role: 'guest' as const };
      }
      if (data.guestUid !== null) {
        throw new Error(`Room ${code} is already full (2/2 players).`);
      }
      if (data.status !== 'lobby') {
        throw new Error(`Room ${code} has already started.`);
      }

      const ev: CoopLastEvent = {
        id: makeEventId(),
        kind: 'join',
        text: `${myName} joined the cafe!`,
        byName: myName,
      };
      tx.update(ref, {
        guestUid: user.uid,
        guestName: myName,
        lastEvent: ev,
        updatedAt: serverTimestamp(),
      });
      return { roomCode: code, role: 'guest' as const };
    });
  } catch (error) {
    // Re-throw friendly room validation messages untouched
    if (
      error instanceof Error &&
      (error.message.includes('was not found') ||
        error.message.includes('already full') ||
        error.message.includes('already finished') ||
        error.message.includes('already started'))
    ) {
      throw error;
    }
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('missing or insufficient permissions')) {
      throw new Error(`Room ${code} is not open to join (already started, full, or closed).`);
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveCoopLobby(code: string, myName: string): Promise<void> {
  const path = `${ROOMS_COL}/${code}`;
  try {
    const ev: CoopLastEvent = {
      id: makeEventId(),
      kind: 'leave',
      text: `${myName} left the lobby`,
      byName: myName,
    };
    await updateDoc(doc(db, ROOMS_COL, code), {
      guestUid: null,
      guestName: null,
      lastEvent: ev,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoopRoom(code: string): Promise<void> {
  const path = `${ROOMS_COL}/${code}`;
  try {
    await deleteDoc(doc(db, ROOMS_COL, code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function hostUpdateLobbySettings(
  code: string,
  mode: GameMode,
  day: number,
  difficulty: DifficultyId
): Promise<void> {
  const path = `${ROOMS_COL}/${code}`;
  try {
    await updateDoc(doc(db, ROOMS_COL, code), {
      mode,
      day: Math.max(1, Math.min(15, day)),
      difficulty,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function hostStartCoopShift(
  code: string,
  hostName: string,
  mode: GameMode,
  day: number,
  difficulty: DifficultyId,
  shiftTimeLeft: number,
  initialCustomers: Customer[]
): Promise<void> {
  const path = `${ROOMS_COL}/${code}`;
  const ev: CoopLastEvent = {
    id: makeEventId(),
    kind: 'start',
    text: mode === 'endless' ? 'Endless Co-op Shift!' : `Day ${day} Co-op Shift!`,
    byName: hostName,
  };
  try {
    await updateDoc(doc(db, ROOMS_COL, code), {
      status: 'playing',
      mode,
      day: Math.max(1, Math.min(15, day)),
      difficulty,
      shiftTimeLeft: Math.max(0, Math.min(100000, shiftTimeLeft)),
      happyHourActive: false,
      coinsEarned: 0,
      tipsEarned: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      servedCustomers: 0,
      missedCustomers: 0,
      fireIceCount: 0,
      mochiServed: 0,
      customers: stripCustomersForFirestore(initialCustomers),
      tray: [],
      lastEvent: ev,
      seq: 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function hostPushRoomSync(
  code: string,
  patch: Partial<{
    shiftTimeLeft: number;
    happyHourActive: boolean;
    customers: Customer[];
    missedCustomers: number;
    streakReset: boolean;
    lastEvent: CoopLastEvent;
  }>,
  _nextSeq: number
): Promise<void> {
  void _nextSeq;
  const ref = doc(db, ROOMS_COL, code);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const cur = snap.data() as CoopRoomDoc;
      if (cur.status !== 'playing') return;

      const clean: Record<string, unknown> = {
        seq: (cur.seq ?? 0) + 1,
        updatedAt: serverTimestamp(),
      };
      if (patch.shiftTimeLeft !== undefined) {
        clean.shiftTimeLeft = Math.max(0, Math.min(100000, patch.shiftTimeLeft));
      }
      if (patch.happyHourActive !== undefined) {
        clean.happyHourActive = patch.happyHourActive;
      }
      if (patch.customers !== undefined) {
        // Merge Host's authoritative spawns/patience/sigh-leaves with any concurrent Guest serves!
        const serverMap = new Map((cur.customers ?? []).map((c) => [c.id, c]));
        const merged: Customer[] = [];
        for (const hc of patch.customers) {
          const sc = serverMap.get(hc.id);
          if (!sc) {
            merged.push(hc);
            continue;
          }
          // If server already marked customer happy/leaving from a serve, preserve server state
          if (sc.leaving === 'happy') {
            merged.push(sc);
            continue;
          }
          const serverServedIds = new Set(sc.orders.filter((o) => o.served).map((o) => o.id));
          const mergedOrders = hc.orders.map((ho) => {
            const so = sc.orders.find((o) => o.id === ho.id);
            if (so && so.served && !ho.served) return so;
            return ho;
          });
          const newlyServedOnServer =
            serverServedIds.size > hc.orders.filter((o) => o.served).length;
          merged.push({
            ...hc,
            orders: mergedOrders,
            patience: newlyServedOnServer ? Math.max(hc.patience, sc.patience) : hc.patience,
            leaving: newlyServedOnServer ? sc.leaving : hc.leaving,
            leaveTimer: newlyServedOnServer ? sc.leaveTimer : hc.leaveTimer,
            lastServedKind: sc.lastServedKind ?? hc.lastServedKind,
            lastServedAt: sc.lastServedAt ?? hc.lastServedAt,
            fireIceAwarded: sc.fireIceAwarded || hc.fireIceAwarded,
            spicyTimer: Math.max(hc.spicyTimer, sc.spicyTimer),
            happyTimer: Math.max(hc.happyTimer, sc.happyTimer),
          });
        }
        clean.customers = stripCustomersForFirestore(merged);
      }
      if (patch.missedCustomers !== undefined) {
        clean.missedCustomers = Math.max(cur.missedCustomers ?? 0, patch.missedCustomers);
      }
      if (patch.streakReset) {
        clean.streak = 0;
      }
      if (patch.lastEvent !== undefined) {
        clean.lastEvent = patch.lastEvent;
      }

      tx.update(ref, clean);
    });
  } catch (error) {
    // Softly log errors on finished/deleted room transitions
    console.warn('Co-op host sync skipped:', error instanceof Error ? error.message : String(error));
  }
}

export async function runCoopTransaction(
  code: string,
  mutator: (room: CoopRoomDoc) => Record<string, unknown> | null
): Promise<boolean> {
  const path = `${ROOMS_COL}/${code}`;
  const ref = doc(db, ROOMS_COL, code);
  try {
    let committed = false;
    await runTransaction(db, async (tx) => {
      committed = false;
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const data = snap.data() as CoopRoomDoc;
      if (data.status !== 'playing') return;
      const update = mutator(data);
      if (!update) return;
      tx.update(ref, {
        ...update,
        seq: (data.seq ?? 0) + 1,
        updatedAt: serverTimestamp(),
      });
      committed = true;
    });
    return committed;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishCoopShift(code: string, playerName: string): Promise<void> {
  const path = `${ROOMS_COL}/${code}`;
  try {
    const ev: CoopLastEvent = {
      id: makeEventId(),
      kind: 'finish',
      text: `${playerName} wrapped up the shift!`,
      byName: playerName,
    };
    await updateDoc(doc(db, ROOMS_COL, code), {
      status: 'finished',
      lastEvent: ev,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Co-op finish skipped:', error instanceof Error ? error.message : String(error));
  }
}

export function subscribeCoopRoom(
  code: string,
  onRoom: (room: CoopRoomDoc | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `${ROOMS_COL}/${code}`;
  return onSnapshot(
    doc(db, ROOMS_COL, code),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom(snap.data() as CoopRoomDoc);
    },
    (error) => {
      if (onError) onError(error instanceof Error ? error : new Error(String(error)));
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/** Ensures no `undefined` values leak into Firestore maps/arrays. */
export function stripCustomersForFirestore(customers: Customer[]): Customer[] {
  return customers.slice(0, 4).map((c) => ({
    ...c,
    noteText: c.noteText ?? null,
    lastServedKind: c.lastServedKind ?? null,
    lastServedAt: c.lastServedAt ?? null,
    orders: c.orders.map((o) => ({
      id: o.id,
      recipe: { ...o.recipe },
      served: Boolean(o.served),
      ...(o.servedAt !== undefined ? { servedAt: o.servedAt } : {}),
    })),
  }));
}

export function stripTrayForFirestore(tray: CoopTrayItem[]): CoopTrayItem[] {
  return tray.slice(0, 5).map((t) => ({
    id: t.id,
    recipe: { ...t.recipe },
    qualityBonus: Boolean(t.qualityBonus),
    createdAt: t.createdAt,
    ...(t.madeByName ? { madeByName: t.madeByName.slice(0, 24) } : {}),
  }));
}
