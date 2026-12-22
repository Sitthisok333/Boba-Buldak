import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  Coins,
  Gift,
  Infinity as InfinityIcon,
  Moon,
  Music,
  Pause,
  Play,
  ShoppingBag,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Awning } from './components/Awning';
import { CafeCanvas } from './components/CafeCanvas';
import { CoopModal } from './components/CoopModal';
import {
  DaySelectModal,
  DifficultyPicker,
  GachaModal,
  type GachaResult,
  MilestonesModal,
  PauseModal,
  RecipesModal,
  ShopModal,
  SummaryModal,
} from './components/Modals';
import { StationsPanel } from './components/StationsPanel';
import { CafeAudioEngine } from './game/audio';
import {
  BACKDROPS,
  DIFFICULTIES,
  GACHA_COST,
  GACHA_DUP_REFUND,
  MILESTONES,
  OUTFITS,
  STICKERS,
  UPGRADES,
  getCompletedStickerSets,
  getDayDef,
} from './game/catalog';
import { renderTitleStorefront } from './game/canvasRenderer';
import { buildCoopServeUpdate } from './game/coopHelpers';
import {
  createCoopRoom,
  deleteCoopRoom,
  finishCoopShift,
  hostPushRoomSync,
  hostStartCoopShift,
  hostUpdateLobbySettings,
  joinCoopRoom,
  leaveCoopLobby,
  runCoopTransaction,
  sanitizeDisplayName,
  stripTrayForFirestore,
  subscribeCoopRoom,
} from './game/coopService';
import type { CoopRole, CoopRoomDoc } from './game/coopTypes';
import { BobaBuldakEngine } from './game/engine';
import { auth, signInWithGoogle, signOutGoogle } from './game/firebase';
import { defaultSyncAdapter, loadLocalSave } from './game/storage';
import type {
  ActiveView,
  BackdropId,
  DifficultyId,
  EngineSnapshot,
  GameMode,
  MilestoneToast,
  ModalId,
  OutfitId,
  SaveData,
  ShiftSummary,
  UpgradeId,
} from './game/types';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function formatCoopError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const raw = err.message.trim();
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (typeof parsed.error === 'string') {
        if (/permission/i.test(parsed.error)) {
          return 'Permission denied for this Co-op action. Please rejoin or start a fresh room.';
        }
        return `${fallback} (${parsed.error.slice(0, 90)})`;
      }
    } catch {
      // Ignore malformed JSON and fall through
    }
    return fallback;
  }
  return raw || fallback;
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadLocalSave());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [view, setView] = useState<ActiveView>('title');
  const [modal, setModal] = useState<ModalId>(null);
  const [summary, setSummary] = useState<ShiftSummary | null>(null);
  const [toast, setToast] = useState<MilestoneToast | null>(null);

  // Firebase Auth & Online Co-op Room State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [coopRoomCode, setCoopRoomCode] = useState<string | null>(null);
  const [coopRole, setCoopRole] = useState<CoopRole | null>(null);
  const [coopRoom, setCoopRoom] = useState<CoopRoomDoc | null>(null);
  const [coopBusy, setCoopBusy] = useState(false);
  const [coopError, setCoopError] = useState<string | null>(null);
  const coopSeqRef = useRef(0);
  const coopStartedRef = useRef(false);
  const coopFinishedRef = useRef(false);
  const coopRoomRef = useRef<CoopRoomDoc | null>(null);
  coopRoomRef.current = coopRoom;

  const audioRef = useRef<CafeAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new CafeAudioEngine(save.musicMuted, save.sfxMuted);
  }

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData): SaveData => {
    const next = updater(saveRef.current);
    saveRef.current = next;
    setSave(next);
    void defaultSyncAdapter.persistSave(next);
    return next;
  }, []);

  const engineRef = useRef<BobaBuldakEngine | null>(null);
  const [snap, setSnap] = useState<EngineSnapshot | null>(null);

  if (!engineRef.current) {
    engineRef.current = new BobaBuldakEngine({
      audio: audioRef.current,
      getSave: () => saveRef.current,
      updateSave,
      onSnapshot: (s) => setSnap(s),
      onShiftEnd: (sum) => {
        setSummary(sum);
        setModal('summary');
      },
      onMilestoneToast: (t) => {
        setToast(t);
      },
    });
  }

  // Auto-dismiss milestone toast after animation
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Sync Cozy Night Mode class on <html> for Tailwind v4 @custom-variant dark
  useEffect(() => {
    document.documentElement.classList.toggle('dark', save.nightMode);
  }, [save.nightMode]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const clearCoopSessionState = useCallback(() => {
    engineRef.current?.attachCoopHooks(null);
    setCoopRoomCode(null);
    setCoopRole(null);
    setCoopRoom(null);
    coopStartedRef.current = false;
    coopFinishedRef.current = false;
  }, []);

  // Subscribe to live Co-op room document when inside a room
  useEffect(() => {
    if (!authReady || !authUser || !coopRoomCode || !coopRole) return;
    const engine = engineRef.current!;
    const myName = sanitizeDisplayName(authUser);

    const unsubscribe = subscribeCoopRoom(
      coopRoomCode,
      (room) => {
        if (!room) {
          const wasPlaying = coopStartedRef.current;
          if (wasPlaying) {
            engine.quitToTitle();
            clearCoopSessionState();
            setView('title');
            setModal('coop');
            setCoopError('The Co-op room was closed by the host.');
          } else {
            clearCoopSessionState();
          }
          return;
        }
        setCoopRoom(room);
        coopSeqRef.current = Math.max(coopSeqRef.current, room.seq ?? 0);

        if (room.status === 'playing' && !coopStartedRef.current) {
          coopStartedRef.current = true;
          coopFinishedRef.current = false;
          engine.attachCoopHooks({
            role: coopRole,
            roomCode: coopRoomCode,
            myName,
            difficulty: room.difficulty,
            onHostSync: (patch) => {
              coopSeqRef.current += 1;
              void hostPushRoomSync(coopRoomCode, patch, coopSeqRef.current);
            },
            onTrayAdd: (item) => {
              void runCoopTransaction(coopRoomCode, (cur) => {
                if ((cur.tray ?? []).length >= 5) return null;
                if ((cur.tray ?? []).some((t) => t.id === item.id)) return null;
                const nextTray = stripTrayForFirestore([
                  ...(cur.tray ?? []),
                  { ...item, madeByName: myName },
                ]);
                return {
                  tray: nextTray,
                  lastEvent: {
                    id: `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                    kind: 'tray_add',
                    text: `${myName} plated an item!`,
                    byName: myName,
                  },
                };
              });
            },
            onTrayDiscard: (trayId) => {
              void runCoopTransaction(coopRoomCode, (cur) => {
                const nextTray = stripTrayForFirestore(
                  (cur.tray ?? []).filter((t) => t.id !== trayId)
                );
                return { tray: nextTray };
              });
            },
            onServeAttempt: (customerId, item) => {
              void runCoopTransaction(coopRoomCode, (cur) =>
                buildCoopServeUpdate(cur, customerId, item, myName, saveRef.current)
              ).then((committed) => {
                if (committed) engine.recordCoopServeStats(item.recipe);
              });
            },
            onShiftFinish: () => {
              void finishCoopShift(coopRoomCode, myName);
            },
          });
          setModal(null);
          setSummary(null);
          setView('playing');
          engine.startCoopShiftLocal(room.mode, room.day, room.customers, room.difficulty);
        } else if (room.status === 'playing' && coopStartedRef.current) {
          engine.applyRemoteRoomState(room);
        } else if (room.status === 'finished' && !coopFinishedRef.current && coopStartedRef.current) {
          coopFinishedRef.current = true;
          engine.attachCoopHooks(null);
          engine.quitToTitle();

          const curSave = saveRef.current;
          const isEndless = room.mode === 'endless';
          const scoreVal = room.score ?? 0;
          const prevStars = curSave.dayStars[room.day] ?? 0;
          let earnedStars = 0;
          let newlyUnlockedDay: number | null = null;
          const isNewHighScore = isEndless && scoreVal > curSave.endlessHighScore;

          if (isEndless) {
            updateSave((prev) => ({
              ...prev,
              coins: prev.coins + (room.coinsEarned ?? 0),
              endlessHighScore: Math.max(prev.endlessHighScore, scoreVal),
              endlessBestStreak: Math.max(prev.endlessBestStreak, room.bestStreak ?? 0),
              endlessTotalServed: prev.endlessTotalServed + (room.servedCustomers ?? 0),
            }));
          } else {
            const def = getDayDef(room.day);
            earnedStars =
              scoreVal >= def.starGoals[2] ? 3 : scoreVal >= def.starGoals[1] ? 2 : 1;
            const nextBestStars = Math.max(prevStars, earnedStars);
            if (room.day < 15 && room.day + 1 > curSave.highestUnlockedDay) {
              newlyUnlockedDay = room.day + 1;
            }
            updateSave((prev) => ({
              ...prev,
              coins: prev.coins + (room.coinsEarned ?? 0),
              dayStars: { ...prev.dayStars, [room.day]: nextBestStars },
              highestUnlockedDay: newlyUnlockedDay
                ? Math.max(prev.highestUnlockedDay, newlyUnlockedDay)
                : prev.highestUnlockedDay,
            }));
            audioRef.current?.starFanfare(earnedStars);
          }

          engine.recordCoopFinishStats(room);

          setSummary({
            mode: room.mode,
            day: room.day,
            difficulty: room.difficulty,
            starsEarned: earnedStars,
            previousStars: prevStars,
            coinsEarned: room.coinsEarned ?? 0,
            tipsEarned: room.tipsEarned ?? 0,
            score: scoreVal,
            isNewHighScore,
            servedCustomers: room.servedCustomers ?? 0,
            missedCustomers: room.missedCustomers ?? 0,
            fireIceCount: room.fireIceCount ?? 0,
            sweetSpots: 0,
            bestStreak: room.bestStreak ?? 0,
            mochiServed: room.mochiServed ?? 0,
            newlyUnlockedDay,
            newMilestones: [],
          });
          setModal('summary');
        }
      },
      (err) => {
        setCoopError(formatCoopError(err, 'Co-op connection interrupted.'));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [authReady, authUser, coopRoomCode, coopRole, updateSave, clearCoopSessionState]);

  // Start / stop engine RAF loop cleanly
  useEffect(() => {
    const engine = engineRef.current!;
    engine.startLoop();
    const audio = audioRef.current!;

    const unlockOnce = () => audio.unlock();
    const handleBlur = () => engine.releaseStuckInputs();
    const handleVisibility = () => {
      if (document.hidden) engine.releaseStuckInputs();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.stopLoop();
      audio.destroy();
    };
  }, []);

  // Keyboard shortcuts: Esc / P to pause during shift or close modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (view === 'playing') {
          if (modal === 'pause') {
            setModal(null);
            engineRef.current?.setPaused(false);
          } else if (!modal) {
            setModal('pause');
            engineRef.current?.setPaused(true);
          } else if (modal !== 'summary') {
            setModal(null);
          }
        } else if (e.key === 'Escape' && modal) {
          setModal(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, modal]);

  // Title Storefront animated Canvas
  const titleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (view !== 'title') return;
    const canvas = titleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(200, Math.round(rect.width * dpr));
      canvas.height = Math.max(150, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const t = (now - start) / 1000;
      const cur = saveRef.current;
      renderTitleStorefront(
        ctx,
        Math.max(200, rect.width),
        Math.max(150, rect.height),
        t,
        cur.nightMode,
        cur.equippedBackdrop,
        cur.equippedOutfit
      );
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [view]);

  // Handlers
  const toggleMusic = () => {
    audioRef.current?.unlock();
    updateSave((prev) => {
      const nextMuted = !prev.musicMuted;
      audioRef.current?.setMusicMuted(nextMuted);
      return { ...prev, musicMuted: nextMuted };
    });
  };

  const toggleSfx = () => {
    audioRef.current?.unlock();
    updateSave((prev) => {
      const nextMuted = !prev.sfxMuted;
      audioRef.current?.setSfxMuted(nextMuted);
      return { ...prev, sfxMuted: nextMuted };
    });
  };

  const toggleNight = () => {
    audioRef.current?.unlock();
    updateSave((prev) => ({ ...prev, nightMode: !prev.nightMode }));
  };

  const setDifficulty = (difficulty: DifficultyId) => {
    audioRef.current?.unlock();
    audioRef.current?.bobaPop();
    updateSave((prev) => ({ ...prev, difficulty }));
  };

  const startShift = (mode: GameMode, day = 1) => {
    audioRef.current?.unlock();
    // Detach any old co-op hooks when starting solo play
    engineRef.current?.attachCoopHooks(null);
    setCoopRoomCode(null);
    setCoopRole(null);
    setCoopRoom(null);
    coopStartedRef.current = false;
    coopFinishedRef.current = false;
    setModal(null);
    setSummary(null);
    setView('playing');
    engineRef.current?.startShift(mode, day);
  };

  // ==================== ONLINE CO-OP HANDLERS ====================
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setCoopError(null);
    try {
      await signInWithGoogle();
    } catch (e) {
      setCoopError(e instanceof Error ? e.message : 'Google Sign-In was canceled.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setCoopError(null);
    await signOutGoogle();
    clearCoopSessionState();
  };

  const handleCreateCoopRoom = async (mode: GameMode, day: number, difficulty: DifficultyId) => {
    if (!authUser) return;
    setCoopBusy(true);
    setCoopError(null);
    try {
      coopStartedRef.current = false;
      coopFinishedRef.current = false;
      const code = await createCoopRoom(authUser, mode, day, difficulty);
      setCoopRole('host');
      setCoopRoomCode(code);
    } catch (e) {
      setCoopError(formatCoopError(e, 'Could not create room.'));
    } finally {
      setCoopBusy(false);
    }
  };

  const handleJoinCoopRoom = async (rawCode: string) => {
    if (!authUser) return;
    setCoopBusy(true);
    setCoopError(null);
    try {
      coopStartedRef.current = false;
      coopFinishedRef.current = false;
      const res = await joinCoopRoom(authUser, rawCode);
      setCoopRole(res.role);
      setCoopRoomCode(res.roomCode);
    } catch (e) {
      setCoopError(formatCoopError(e, 'Could not join room.'));
    } finally {
      setCoopBusy(false);
    }
  };

  const handleUpdateCoopLobby = async (mode: GameMode, day: number, difficulty: DifficultyId) => {
    if (!coopRoomCode || coopRole !== 'host') return;
    setCoopError(null);
    try {
      await hostUpdateLobbySettings(coopRoomCode, mode, day, difficulty);
    } catch (e) {
      setCoopError(formatCoopError(e, 'Could not update settings.'));
    }
  };

  const handleStartCoopShift = async () => {
    if (!authUser || !coopRoomCode || !coopRoomRef.current || coopRole !== 'host') return;
    setCoopBusy(true);
    setCoopError(null);
    try {
      const r = coopRoomRef.current;
      const engine = engineRef.current!;
      const myName = sanitizeDisplayName(authUser);
      coopStartedRef.current = false;
      const { customers: seeded, shiftDuration } = engine.buildInitialCoopShiftSeed(
        r.mode,
        r.day,
        r.difficulty
      );
      await hostStartCoopShift(
        coopRoomCode,
        myName,
        r.mode,
        r.day,
        r.difficulty,
        shiftDuration,
        seeded
      );
    } catch (e) {
      setCoopError(formatCoopError(e, 'Could not start shift.'));
    } finally {
      setCoopBusy(false);
    }
  };

  const handleLeaveCoopRoom = async () => {
    if (!coopRoomCode || !authUser) return;
    const code = coopRoomCode;
    const role = coopRole;
    const myName = sanitizeDisplayName(authUser);
    setCoopBusy(true);
    try {
      if (role === 'host' && coopRoomRef.current?.status === 'lobby') {
        await deleteCoopRoom(code);
      } else if (role === 'guest' && coopRoomRef.current?.status === 'lobby') {
        await leaveCoopLobby(code, myName);
      }
      clearCoopSessionState();
    } catch (e) {
      setCoopError(formatCoopError(e, 'Could not leave room.'));
    } finally {
      setCoopBusy(false);
    }
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lv = saveRef.current.upgrades[id] ?? 0;
    if (lv >= def.maxLevel) return;
    const cost = def.costs[lv];
    if (saveRef.current.coins < cost) return;
    audioRef.current?.coinChime(3);
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      upgrades: { ...prev.upgrades, [id]: lv + 1 },
    }));
  };

  const handleSelectBackdrop = (id: BackdropId) => {
    const def = BACKDROPS.find((b) => b.id === id);
    if (!def) return;
    const cur = saveRef.current;
    if (cur.ownedBackdrops.includes(id)) {
      audioRef.current?.bobaPop();
      updateSave((prev) => ({ ...prev, equippedBackdrop: id }));
    } else if (cur.coins >= def.cost) {
      audioRef.current?.coinChime(2);
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - def.cost,
        ownedBackdrops: [...prev.ownedBackdrops, id],
        equippedBackdrop: id,
      }));
    }
  };

  const handleSelectOutfit = (id: OutfitId) => {
    const def = OUTFITS.find((o) => o.id === id);
    if (!def) return;
    const cur = saveRef.current;
    if (cur.ownedOutfits.includes(id)) {
      audioRef.current?.bobaPop();
      updateSave((prev) => ({ ...prev, equippedOutfit: id }));
    } else if (cur.coins >= def.cost) {
      audioRef.current?.coinChime(2);
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - def.cost,
        ownedOutfits: [...prev.ownedOutfits, id],
        equippedOutfit: id,
      }));
    }
  };

  const handlePullGacha = (): GachaResult | null => {
    if (saveRef.current.coins < GACHA_COST) return null;
    audioRef.current?.gachaCrank();
    const roll = Math.random();
    const pool =
      roll < 0.14
        ? STICKERS.filter((s) => s.rarity === 'star')
        : roll < 0.42
        ? STICKERS.filter((s) => s.rarity === 'rare')
        : STICKERS.filter((s) => s.rarity === 'common');
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? STICKERS[0];
    const prevCount = saveRef.current.stickers[chosen.id] ?? 0;
    const isDuplicate = prevCount > 0;
    const refund = isDuplicate ? GACHA_DUP_REFUND : 0;

    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - GACHA_COST + refund,
      stickers: { ...prev.stickers, [chosen.id]: (prev.stickers[chosen.id] ?? 0) + 1 },
      stats: { ...prev.stats, totalGachaPulls: prev.stats.totalGachaPulls + 1 },
    }));
    audioRef.current?.gachaPop();
    engineRef.current?.checkMilestones();

    return { stickerId: chosen.id, isDuplicate, refund };
  };

  const activeSnap = snap;
  const totalStars = Object.values(save.dayStars).reduce((a, b) => a + b, 0);
  const completedSets = getCompletedStickerSets(save.stickers).length;

  return (
    <div className="min-h-screen h-full flex flex-col bg-[var(--cafe-bg)] text-[var(--cafe-ink)] relative overflow-hidden">
      {/* Mid-shift Milestone Toast */}
      {toast && (
        <div
          key={toast.id}
          className="fixed top-16 left-1/2 z-[60] pointer-events-none px-5 py-2.5 rounded-2xl border-[2.5px] border-[var(--cafe-ink)] shadow-md flex items-center gap-2.5 animate-cafe-toast whitespace-nowrap"
          style={{ backgroundColor: 'var(--cafe-primary)', color: 'var(--cafe-btn-text)' }}
        >
          <Award className="w-5 h-5 shrink-0" />
          <div className="leading-tight">
            <div className="font-display font-bold text-sm">Milestone: {toast.title}!</div>
            <div className="text-[11px] font-extrabold opacity-90">+{toast.reward} coins earned</div>
          </div>
        </div>
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {view === 'title' ? (
        <div className="flex flex-col flex-1 min-h-screen">
          {/* Full-width scalloped cafe awning */}
          <Awning />

          <div className="flex-1 flex flex-col items-center justify-between px-4 py-3 max-w-5xl w-full mx-auto gap-3">
            {/* Top group: Utility toggles + Cafe Title Badge */}
            <div className="w-full flex flex-col items-center gap-2 shrink-0">
              <div className="w-full flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-extrabold text-[var(--cafe-ink-soft)] tabular-nums">
                  <span className="flex items-center gap-1 text-[var(--cafe-ink)]">
                    <Coins className="w-4 h-4 text-[#D99B52]" /> {save.coins}
                  </span>
                  <span>·</span>
                  <span>{totalStars}/45 ★</span>
                  <span>·</span>
                  <span>{save.milestonesClaimed.length}/{MILESTONES.length} badges</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMusic}
                    className="cafe-chip px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    aria-label="Toggle music"
                  >
                    <Music className="w-3.5 h-3.5" />
                    {save.musicMuted ? 'Off' : 'On'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleSfx}
                    className="cafe-chip px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    aria-label="Toggle sound effects"
                  >
                    {save.sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    SFX
                  </button>
                  <button
                    type="button"
                    onClick={toggleNight}
                    className="cafe-chip px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    aria-label="Toggle Night Mode"
                  >
                    {save.nightMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    {save.nightMode ? 'Day' : 'Night'}
                  </button>
                </div>
              </div>

              {/* Cafe Title + Dedication Subtitle */}
              <div className="text-center pt-0.5">
                <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-none text-[var(--cafe-ink)]">
                  Boba &amp; Buldak
                </h1>
                <p className="font-display font-semibold text-base sm:text-lg lg:text-xl text-[var(--cafe-caramel)] mt-1">
                  Madam Caitlin&apos;s Cozy Boba &amp; Buldak Cafe 💛
                </p>
              </div>
            </div>

            {/* Dedicated unobstructed character showcase strictly between title badge and bottom menu buttons */}
            <div className="flex-1 min-h-[210px] max-h-[340px] w-full max-w-[780px] flex items-center justify-center my-1">
              <div className="w-full h-full min-h-[210px] rounded-3xl overflow-hidden border-[3px] border-[var(--cafe-ink)] shadow-[0_5px_0_var(--cafe-shadow)] bg-[var(--cafe-card-elev)]">
                <canvas ref={titleCanvasRef} className="w-full h-full block" />
              </div>
            </div>

            {/* Bottom Menu Group */}
            <div className="w-full flex flex-col items-center gap-2.5 shrink-0 pb-1">
              {/* Persisted Difficulty Selector */}
              <div className="text-center">
                <div className="text-[11px] font-extrabold text-[var(--cafe-ink-soft)] mb-1.5">
                  Difficulty · {DIFFICULTIES[save.difficulty].tagline}
                </div>
                <DifficultyPicker value={save.difficulty} onChange={setDifficulty} />
              </div>

              {/* Primary Play Actions */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-0.5">
              <button
                type="button"
                onClick={() => setModal('day_select')}
                className="cafe-btn cafe-btn-primary px-7 py-3 rounded-2xl text-lg font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                Play Campaign
              </button>
              <button
                type="button"
                onClick={() => startShift('endless', 15)}
                className="cafe-btn px-5 py-3 rounded-2xl text-base font-bold bg-[var(--cafe-card-elev)] flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <InfinityIcon className="w-5 h-5" />
                Endless Cozy Rush
              </button>
              <button
                type="button"
                onClick={() => {
                  setCoopError(null);
                  setModal('coop');
                }}
                className="cafe-btn px-5 py-3 rounded-2xl text-base font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'var(--cafe-mint)', color: '#231922' }}
              >
                <Users className="w-5 h-5" />
                Online Co-op
              </button>
            </div>

            {/* Secondary Progression Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setModal('shop')}
                className="cafe-chip px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" /> Shop &amp; Decor
              </button>
              <button
                type="button"
                onClick={() => setModal('gacha')}
                className="cafe-chip px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4" /> Gacha ({completedSets}/3 sets)
              </button>
              <button
                type="button"
                onClick={() => setModal('recipes')}
                className="cafe-chip px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" /> Recipe Book
              </button>
              <button
                type="button"
                onClick={() => setModal('milestones')}
                className="cafe-chip px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4" /> Milestones
              </button>
            </div>
            </div>
          </div>
        </div>
      ) : (
        /* ==================== ACTIVE CAFE SHIFT VIEW ==================== */
        <div className="flex flex-col h-screen overflow-hidden">
          <Awning compact />

          {/* Compact Single-Row Top HUD */}
          <header className="px-3 py-1.5 border-b-2 border-[var(--cafe-border)] bg-[var(--cafe-card-elev)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-display font-bold text-base whitespace-nowrap shrink-0 flex items-center gap-1.5">
                {coopRoomCode && coopRoom ? (
                  <>
                    <Users className="w-4 h-4 text-[var(--cafe-mint)]" />
                    Co-op {coopRoomCode} · {DIFFICULTIES[coopRoom.difficulty].label}
                  </>
                ) : activeSnap?.mode === 'endless' ? (
                  <>
                    <InfinityIcon className="w-4 h-4 text-[var(--cafe-caramel)]" />
                    Endless · {DIFFICULTIES[save.difficulty].label}
                  </>
                ) : (
                  <>
                    Day {activeSnap?.day ?? 1} · {DIFFICULTIES[save.difficulty].label}
                  </>
                )}
              </span>

              {coopRoom && (
                <span className="hidden lg:inline text-[11px] font-extrabold text-[var(--cafe-ink-soft)] whitespace-nowrap">
                  {coopRoom.hostName} &amp; {coopRoom.guestName ?? 'Partner'}
                </span>
              )}

              <span className="text-[var(--cafe-border)] font-bold hidden sm:inline">|</span>

              <div className="flex items-center gap-3 text-xs font-extrabold tabular-nums whitespace-nowrap">
                <span className="flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-[#D99B52]" />
                  {save.coins + (activeSnap?.isPlaying ? activeSnap.coinsEarned : 0)}
                </span>
                <span>Score {activeSnap?.score ?? 0}</span>
                <span className="hidden md:inline">Streak {activeSnap?.streak ?? 0}</span>
                <span className="font-display text-sm text-[var(--cafe-spicy)]">
                  {activeSnap?.mode === 'endless'
                    ? '∞ Chill'
                    : formatClock(activeSnap?.shiftTimeLeft ?? 90)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleMusic}
                className="cafe-chip p-1.5 rounded-lg cursor-pointer"
                title={save.musicMuted ? 'Unmute music' : 'Mute music'}
                aria-label="Toggle music"
              >
                <Music className={`w-4 h-4 ${save.musicMuted ? 'opacity-40' : ''}`} />
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                className="cafe-chip p-1.5 rounded-lg cursor-pointer"
                title={save.sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
                aria-label="Toggle SFX"
              >
                {save.sfxMuted ? <VolumeX className="w-4 h-4 opacity-50" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={toggleNight}
                className="cafe-chip p-1.5 rounded-lg cursor-pointer"
                title="Toggle Cozy Night Mode"
                aria-label="Toggle Night Mode"
              >
                {save.nightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal('pause');
                  engineRef.current?.setPaused(true);
                }}
                className="cafe-btn cafe-btn-primary px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
            </div>
          </header>

          {/* Animated High-DPI Cafe Canvas Stage (Customers, Mochi VIP, Order Bubbles, Particles) */}
          <CafeCanvas
            engine={engineRef.current!}
            bannerText={activeSnap?.bannerText ?? null}
            bannerSub={activeSnap?.bannerSub ?? null}
            happyHourActive={activeSnap?.happyHourActive ?? false}
            happyHourLeft={activeSnap?.happyHourLeft ?? 0}
          />

          {/* Serving Tray + 3 Side-by-Side HTML Kitchen Stations */}
          {activeSnap && (
            <StationsPanel engine={engineRef.current!} snap={activeSnap} save={save} />
          )}
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      {modal === 'day_select' && (
        <DaySelectModal
          save={save}
          onClose={() => setModal(null)}
          onChangeDifficulty={setDifficulty}
          onStartDay={(d) => startShift('campaign', d)}
          onStartEndless={() => startShift('endless', 15)}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          save={save}
          onClose={() => setModal(null)}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectBackdrop={handleSelectBackdrop}
          onSelectOutfit={handleSelectOutfit}
        />
      )}

      {modal === 'gacha' && (
        <GachaModal
          save={save}
          onClose={() => setModal(null)}
          onPullGacha={handlePullGacha}
        />
      )}

      {modal === 'recipes' && <RecipesModal onClose={() => setModal(null)} />}

      {modal === 'milestones' && (
        <MilestonesModal save={save} onClose={() => setModal(null)} />
      )}

      {modal === 'coop' && (
        <CoopModal
          user={authUser}
          authReady={authReady}
          authBusy={authBusy}
          room={coopRoom}
          role={coopRole}
          busy={coopBusy}
          error={coopError}
          defaultMode="campaign"
          defaultDay={save.highestUnlockedDay}
          defaultDifficulty={save.difficulty}
          onClose={() => setModal(null)}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onCreateRoom={handleCreateCoopRoom}
          onJoinRoom={handleJoinCoopRoom}
          onUpdateLobby={handleUpdateCoopLobby}
          onStartShift={handleStartCoopShift}
          onLeaveRoom={handleLeaveCoopRoom}
        />
      )}

      {modal === 'pause' && (
        <PauseModal
          save={save}
          isEndless={activeSnap?.mode === 'endless' || Boolean(coopRoomCode)}
          isCoop={Boolean(coopRoomCode)}
          onResume={() => {
            setModal(null);
            engineRef.current?.setPaused(false);
          }}
          onRestart={() => {
            startShift(activeSnap?.mode ?? 'campaign', activeSnap?.day ?? 1);
          }}
          onFinishSaveEndless={() => {
            if (coopRoomCode && authUser) {
              void finishCoopShift(coopRoomCode, sanitizeDisplayName(authUser));
            } else {
              engineRef.current?.finishAndSaveShift();
            }
          }}
          onQuitToTitle={() => {
            if (coopRoomCode && authUser) {
              void finishCoopShift(coopRoomCode, sanitizeDisplayName(authUser));
            }
            engineRef.current?.quitToTitle();
            clearCoopSessionState();
            setModal(null);
            setView('title');
          }}
          onToggleMusic={toggleMusic}
          onToggleSfx={toggleSfx}
          onToggleNight={toggleNight}
        />
      )}

      {modal === 'summary' && summary && (
        <SummaryModal
          summary={summary}
          onNextDay={() => startShift('campaign', Math.min(15, summary.day + 1))}
          onReplay={() => startShift(summary.mode, summary.day)}
          onOpenShop={() => {
            engineRef.current?.quitToTitle();
            clearCoopSessionState();
            setView('title');
            setModal('shop');
          }}
          onTitle={() => {
            engineRef.current?.quitToTitle();
            clearCoopSessionState();
            setModal(null);
            setView('title');
          }}
        />
      )}
    </div>
  );
}
