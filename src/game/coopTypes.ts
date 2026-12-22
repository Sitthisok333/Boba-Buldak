import type { Customer, DifficultyId, GameMode, TrayItem } from './types';

export type CoopRole = 'host' | 'guest';
export type CoopRoomStatus = 'lobby' | 'playing' | 'finished';

export interface CoopLastEvent {
  id: string;
  kind:
    | 'join'
    | 'leave'
    | 'start'
    | 'serve'
    | 'fire_ice'
    | 'vip'
    | 'tray_add'
    | 'tray_drop'
    | 'happy_hour'
    | 'finish';
  text: string;
  subText?: string | null;
  byName: string;
  slotIndex?: number;
}

export interface CoopTrayItem extends TrayItem {
  madeByName?: string;
}

export interface CoopRoomDoc {
  roomCode: string;
  hostUid: string;
  hostName: string;
  guestUid: string | null;
  guestName: string | null;
  status: CoopRoomStatus;
  mode: GameMode;
  day: number;
  difficulty: DifficultyId;
  shiftTimeLeft: number;
  happyHourActive: boolean;
  coinsEarned: number;
  tipsEarned: number;
  score: number;
  streak: number;
  bestStreak: number;
  servedCustomers: number;
  missedCustomers: number;
  fireIceCount: number;
  mochiServed: number;
  customers: Customer[];
  tray: CoopTrayItem[];
  lastEvent?: CoopLastEvent | null;
  seq: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CoopSession {
  roomCode: string;
  role: CoopRole;
  myName: string;
  partnerName: string | null;
  room: CoopRoomDoc;
}
