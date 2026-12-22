import { useState } from 'react';
import {
  Check,
  Copy,
  Infinity as InfinityIcon,
  LogIn,
  LogOut,
  Play,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CAMPAIGN_DAYS, DIFFICULTIES } from '../game/catalog';
import { normalizeRoomCode } from '../game/coopService';
import type { CoopRole, CoopRoomDoc } from '../game/coopTypes';
import type { DifficultyId, GameMode } from '../game/types';
import { DifficultyPicker } from './Modals';

interface CoopModalProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  room: CoopRoomDoc | null;
  role: CoopRole | null;
  busy: boolean;
  error: string | null;
  defaultMode: GameMode;
  defaultDay: number;
  defaultDifficulty: DifficultyId;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onCreateRoom: (mode: GameMode, day: number, difficulty: DifficultyId) => void;
  onJoinRoom: (code: string) => void;
  onUpdateLobby: (mode: GameMode, day: number, difficulty: DifficultyId) => void;
  onStartShift: () => void;
  onLeaveRoom: () => void;
}

export function CoopModal({
  user,
  authReady,
  authBusy,
  room,
  role,
  busy,
  error,
  defaultMode,
  defaultDay,
  defaultDifficulty,
  onClose,
  onSignIn,
  onSignOut,
  onCreateRoom,
  onJoinRoom,
  onUpdateLobby,
  onStartShift,
  onLeaveRoom,
}: CoopModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [createMode, setCreateMode] = useState<GameMode>(defaultMode);
  const [createDay, setCreateDay] = useState<number>(defaultDay);
  const [createDiff, setCreateDiff] = useState<DifficultyId>(defaultDifficulty);

  const handleCopy = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isHost = role === 'host';
  const activeMode = room ? room.mode : createMode;
  const activeDay = room ? room.day : createDay;
  const activeDiff = room ? room.difficulty : createDiff;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#231922]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="cafe-card rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden animate-cafe-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[var(--cafe-border)] bg-[var(--cafe-card-elev)]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[var(--cafe-caramel)]" />
            <div>
              <h2 className="font-display font-bold text-xl leading-tight">Online Co-op Cafe</h2>
              <p className="text-xs font-bold text-[var(--cafe-ink-soft)]">
                Cook together in real time with a 6-character room code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border-2 border-[var(--cafe-border)] hover:border-[var(--cafe-ink)] cursor-pointer"
            aria-label="Close co-op modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto cafe-pill-scroll flex flex-col gap-4">
          {error && (
            <div className="rounded-xl border-2 border-[#EC4C3B] bg-[#EC4C3B]/10 px-3.5 py-2 text-xs font-extrabold text-[#B71C1C] dark:text-[#FF9E92]">
              {error}
            </div>
          )}

          {/* Step 1: Google Sign-In */}
          {!authReady ? (
            <div className="cafe-surface rounded-2xl p-6 text-center text-sm font-bold text-[var(--cafe-ink-soft)]">
              Connecting to Google Sign-In…
            </div>
          ) : !user ? (
            <div className="cafe-surface rounded-2xl p-6 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full border-2 border-[var(--cafe-ink)] bg-[var(--cafe-primary)]/30 flex items-center justify-center">
                <Users className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Sign in to play Online Co-op</h3>
                <p className="text-xs font-bold text-[var(--cafe-ink-soft)] mt-1 max-w-sm">
                  Use Google Sign-In so you and a partner can share customers, the Serving Tray, coins, and Fire &amp; Ice combos live. Only your first name is shared in the room.
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="cafe-btn cafe-btn-primary px-5 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {authBusy ? 'Signing in…' : 'Sign in with Google'}
              </button>
            </div>
          ) : room ? (
            /* Step 3: Active Room Lobby */
            <div className="flex flex-col gap-4">
              <div className="cafe-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold text-[var(--cafe-ink-soft)]">
                    Share this 6-character code
                  </div>
                  <div className="font-display font-bold text-3xl tracking-[0.18em] tabular-nums leading-tight">
                    {room.roomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="cafe-btn px-4 py-2 rounded-xl text-xs font-bold bg-[var(--cafe-chip)] flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
                >
                  {copied ? <Check className="w-4 h-4 text-[#4B9B63]" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
              </div>

              {/* Players */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="cafe-surface rounded-2xl p-3">
                  <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)]">Host</div>
                  <div className="font-display font-bold text-base truncate mt-0.5">
                    {room.hostName}
                  </div>
                  <div className="text-[11px] font-bold text-[#4B9B63] dark:text-[#7DD39D]">
                    Ready {isHost ? '(You)' : ''}
                  </div>
                </div>
                <div className="cafe-surface rounded-2xl p-3">
                  <div className="text-[10px] font-extrabold text-[var(--cafe-ink-soft)]">Partner</div>
                  <div className="font-display font-bold text-base truncate mt-0.5">
                    {room.guestName ?? 'Waiting…'}
                  </div>
                  <div className="text-[11px] font-bold text-[var(--cafe-ink-soft)]">
                    {room.guestUid
                      ? role === 'guest'
                        ? 'Ready (You)'
                        : 'Joined & ready!'
                      : 'Share room code'}
                  </div>
                </div>
              </div>

              {/* Mode, Day & Difficulty */}
              <div className="cafe-surface rounded-2xl p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[var(--cafe-ink-soft)]">
                    Shift Settings {isHost ? '' : '(Host chooses)'}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateLobby('campaign', activeDay, activeDiff)}
                      className={`cafe-chip px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer disabled:opacity-60 ${
                        activeMode === 'campaign' ? 'cafe-chip-active' : ''
                      }`}
                    >
                      Campaign
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateLobby('endless', activeDay, activeDiff)}
                      className={`cafe-chip px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-60 ${
                        activeMode === 'endless' ? 'cafe-chip-active' : ''
                      }`}
                    >
                      <InfinityIcon className="w-3 h-3" /> Endless
                    </button>
                  </div>
                </div>

                {activeMode === 'campaign' && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">Day</span>
                    <select
                      disabled={!isHost}
                      value={activeDay}
                      onChange={(e) =>
                        onUpdateLobby(activeMode, Number(e.target.value), activeDiff)
                      }
                      className="rounded-xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-bg)] px-2.5 py-1 text-xs font-extrabold disabled:opacity-65"
                    >
                      {CAMPAIGN_DAYS.map((d) => (
                        <option key={d.day} value={d.day}>
                          Day {d.day} — {d.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold">
                    {DIFFICULTIES[activeDiff].label} ·{' '}
                    <span className="text-[var(--cafe-ink-soft)] font-semibold">
                      {DIFFICULTIES[activeDiff].tagline}
                    </span>
                  </span>
                  {isHost && (
                    <DifficultyPicker
                      value={activeDiff}
                      onChange={(d) => onUpdateLobby(activeMode, activeDay, d)}
                      compact
                    />
                  )}
                </div>
              </div>

              <div className="flex gap-2.5">
                {room.status === 'finished' ? (
                  <div className="cafe-surface flex-1 py-2.5 px-3 rounded-2xl text-xs font-extrabold text-center text-[var(--cafe-ink-soft)]">
                    This Co-op shift has already finished! Leave to start a new room.
                  </div>
                ) : isHost ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onStartShift}
                    className="cafe-btn cafe-btn-primary flex-1 py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {room.guestUid ? 'Start Co-op Shift!' : 'Start Now (Partner can wait)'}
                  </button>
                ) : (
                  <div className="cafe-surface flex-1 py-2.5 px-3 rounded-2xl text-xs font-extrabold text-center text-[var(--cafe-ink-soft)]">
                    Waiting for {room.hostName} to start the shift…
                  </div>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onLeaveRoom}
                  className="cafe-chip px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer"
                >
                  {room.status === 'finished' ? 'New Room' : isHost ? 'Close Room' : 'Leave'}
                </button>
              </div>
            </div>
          ) : (
            /* Step 2: Signed In — Create or Join Room */
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="text-xs font-extrabold text-[var(--cafe-ink-soft)]">
                  Signed in as <span className="text-[var(--cafe-ink)]">{user.displayName ?? 'Chef'}</span>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-xs font-extrabold text-[var(--cafe-ink-soft)] hover:text-[#EC4C3B] flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>

              {/* Create Room Card */}
              <div className="cafe-surface rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base">Create a Room</h3>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setCreateMode('campaign')}
                      className={`cafe-chip px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                        createMode === 'campaign' ? 'cafe-chip-active' : ''
                      }`}
                    >
                      Campaign
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateMode('endless')}
                      className={`cafe-chip px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                        createMode === 'endless' ? 'cafe-chip-active' : ''
                      }`}
                    >
                      <InfinityIcon className="w-3 h-3" /> Endless
                    </button>
                  </div>
                </div>

                {createMode === 'campaign' && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--cafe-ink-soft)]">Starting Day</span>
                    <select
                      value={createDay}
                      onChange={(e) => setCreateDay(Number(e.target.value))}
                      className="rounded-xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-bg)] px-2.5 py-1 text-xs font-extrabold"
                    >
                      {CAMPAIGN_DAYS.map((d) => (
                        <option key={d.day} value={d.day}>
                          Day {d.day} — {d.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <DifficultyPicker value={createDiff} onChange={setCreateDiff} compact />

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCreateRoom(createMode, createDay, createDiff)}
                  className="cafe-btn cafe-btn-primary w-full py-2.5 rounded-2xl text-sm font-bold cursor-pointer"
                >
                  {busy ? 'Creating Room…' : 'Create 6-Char Co-op Room'}
                </button>
              </div>

              {/* Join Room Card */}
              <div className="cafe-surface rounded-2xl p-4 flex flex-col gap-2.5">
                <h3 className="font-display font-bold text-base">Join with a 6-Character Code</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="ABC123"
                    className="flex-1 rounded-xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-bg)] px-3.5 py-2 font-display font-bold text-lg tracking-[0.2em] uppercase text-center focus:outline-none focus:border-[var(--cafe-ink)]"
                  />
                  <button
                    type="button"
                    disabled={busy || joinCode.length !== 6}
                    onClick={() => onJoinRoom(joinCode)}
                    className="cafe-btn px-5 py-2 rounded-xl text-sm font-bold bg-[var(--cafe-mint)] text-[#231922] cursor-pointer whitespace-nowrap"
                  >
                    Join Room
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
